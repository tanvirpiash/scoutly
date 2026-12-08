import { PGlite } from "@electric-sql/pglite";
import { drizzle as drizzleNodePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { Pool } from "pg";
import * as schema from "./schema";

/**
 * Two database backends, same Drizzle schema and migrations:
 *
 * - **Postgres (production, Vercel + Neon)** when `DATABASE_URL` is set. Serverless functions have
 *   no persistent disk, so the data must live in a hosted database.
 * - **PGlite (local development)** otherwise: an embedded Postgres in `DATABASE_DIR`, so the app
 *   runs after `bun install` with no accounts or services.
 */
export const isPostgres = () => !!process.env.DATABASE_URL;

function isAlive(pid: number) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
}

/**
 * PGlite allows one process per data directory; a second one corrupts it. Next.js dev loads route
 * modules in helper processes, so the database is opened lazily (see `db` below) and guarded by a
 * pid lock file so e.g. `bun run db:seed` fails loudly while the dev server is running.
 */
function acquireLock(dir: string) {
  const lockFile = `${dir}.lock`;
  try {
    const holder = Number.parseInt(readFileSync(lockFile, "utf8"), 10);
    if (holder && holder !== process.pid && isAlive(holder)) {
      throw new Error(
        `PGlite database at ${dir} is in use by process ${holder}. ` +
          `Stop that process (e.g. the dev server) before opening it here.`,
      );
    }
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  writeFileSync(lockFile, String(process.pid));
  process.once("exit", () => {
    try {
      if (readFileSync(lockFile, "utf8") === String(process.pid)) rmSync(lockFile);
    } catch {
      /* already gone */
    }
  });
}

/** The app is written against node-postgres Drizzle; PGlite's Drizzle instance has the same query API. */
export type Database = NodePgDatabase<typeof schema>;
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];
export type DbOrTx = Database | Transaction;

function createPostgres(): Database {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    max: Number(process.env.DATABASE_POOL_MAX ?? 5),
    idleTimeoutMillis: 10_000,
  });
  // On Vercel Fluid compute, let the platform close idle connections before a function suspends.
  if (process.env.VERCEL) {
    import("@vercel/functions").then(({ attachDatabasePool }) => attachDatabasePool(pool)).catch(() => {});
  }
  return drizzleNodePg({ client: pool, schema });
}

function createPglite(): Database {
  const dir = path.resolve(process.env.DATABASE_DIR ?? "./.data/pglite");
  mkdirSync(path.dirname(dir), { recursive: true });
  acquireLock(dir);
  return drizzlePglite({ client: new PGlite(dir), schema }) as unknown as Database;
}

// One instance per process, shared across Next.js bundles (route handlers, server actions, instrumentation).
const globalForDb = globalThis as unknown as { __scoutlyDb?: Database };

export function getDb(): Database {
  return (globalForDb.__scoutlyDb ??= isPostgres() ? createPostgres() : createPglite());
}

/** Lazily-opened database handle (nothing connects until the first query). */
export const db: Database = new Proxy({} as Database, {
  get(_target, prop) {
    const real = getDb();
    const value = Reflect.get(real, prop, real);
    return typeof value === "function" ? value.bind(real) : value;
  },
});

export { schema };
