export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { migrateDb } = await import("./server/db/migrate");
    await migrateDb();
  }
}
