/** Load (or reset to) the demo data set. Stop the dev server first when using local PGlite. */
import { runMigrations } from "../src/server/db/migrate";
import { resetDemoData, demoConfig } from "../src/server/demo";

await runMigrations();
const result = await resetDemoData();
console.log(`Demo data loaded: ${result.media} media, ${result.leads} leads. Login: ${demoConfig().email} / ${demoConfig().password}`);
process.exit(0);
