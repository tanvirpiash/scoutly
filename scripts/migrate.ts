/** Apply migrations + default settings. Uses DATABASE_URL (Postgres) if set, otherwise local PGlite. */
import { runMigrations } from "../src/server/db/migrate";
import { isPostgres } from "../src/server/db";

await runMigrations();
console.log(`Migrations applied (${isPostgres() ? "Postgres via DATABASE_URL" : "local PGlite"}).`);
process.exit(0);
