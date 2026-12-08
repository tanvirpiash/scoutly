export async function register() {
  // Only local PGlite migrates at runtime. With Postgres (Vercel + Neon) migrations run in the build
  // step, and register() also runs inside the proxy (middleware) function, which must not load the
  // database drivers at all.
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.VERCEL || process.env.DATABASE_URL) return;
  const { migrateDb } = await import("./server/db/migrate");
  await migrateDb();
}
