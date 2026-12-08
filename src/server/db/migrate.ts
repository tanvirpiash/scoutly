import path from "node:path";
import { getDb, isPostgres } from "./index";
import { settings } from "./schema";

export const DEFAULT_SETTINGS: Record<string, string> = {
  contact_number: "01700000000",
  whatsapp_number: "01700000000",
  conditions: "<p>Terms and conditions go here.</p>",
  bonus_payment_cycle: "year",
  bonus_payment_tenure: "1",
  lead_referral_payment: "500.00",
  lead_payment_tenure: "Monthly",
};

const migrationsFolder = () => path.resolve(process.cwd(), "drizzle");

/** Apply all pending migrations and insert missing default settings. */
export async function runMigrations() {
  const db = getDb();
  if (isPostgres()) {
    const { migrate } = await import("drizzle-orm/node-postgres/migrator");
    await migrate(db, { migrationsFolder: migrationsFolder() });
  } else {
    const { migrate } = await import("drizzle-orm/pglite/migrator");
    // PGlite's Drizzle instance is typed as node-postgres (see db/index.ts).
    await migrate(db as never, { migrationsFolder: migrationsFolder() });
  }
  await db
    .insert(settings)
    .values(Object.entries(DEFAULT_SETTINGS).map(([key, value]) => ({ key, value })))
    .onConflictDoNothing({ target: settings.key });
}

const globalForMigrate = globalThis as unknown as { __scoutlyMigrated?: Promise<void> };

/**
 * Called at request time. With PGlite (local dev) it migrates once per process so a fresh clone
 * just works. With Postgres it does nothing: migrations run once per deploy in the build step
 * (`bun run db:migrate`), not on every serverless cold start.
 */
export function migrateDb(): Promise<void> {
  if (isPostgres()) return Promise.resolve();
  globalForMigrate.__scoutlyMigrated ??= runMigrations();
  return globalForMigrate.__scoutlyMigrated;
}
