/**
 * Create the first superadmin (and default settings).
 *   SEED_ADMIN_EMAIL=you@example.com SEED_ADMIN_PASSWORD=secret123 bun run db:seed
 * Stop the dev server first: PGlite allows a single process per data directory.
 */
import { countPanelUsers, createPanelUser } from "../src/server/auth";
import { runMigrations } from "../src/server/db/migrate";

const email = process.env.SEED_ADMIN_EMAIL ?? "admin@scoutly.local";
const password = process.env.SEED_ADMIN_PASSWORD;
const name = process.env.SEED_ADMIN_NAME ?? "Super Admin";

await runMigrations();

if ((await countPanelUsers()) > 0) {
  console.log("Users already exist; nothing to seed.");
} else if (!password || password.length < 8) {
  console.error("Set SEED_ADMIN_PASSWORD (min 8 chars) to create the first superadmin.");
  process.exit(1);
} else {
  await createPanelUser({ name, email, password, role: "superadmin" });
  console.log(`Created superadmin ${email}`);
}
process.exit(0);
