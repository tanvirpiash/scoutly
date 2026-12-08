import { auth } from "@/server/auth";
import { migrateDb } from "@/server/db/migrate";
import { toNextJsHandler } from "better-auth/next-js";

const handlers = toNextJsHandler(auth);

export async function GET(req: Request) {
  await migrateDb();
  return handlers.GET(req);
}

export async function POST(req: Request) {
  await migrateDb();
  return handlers.POST(req);
}
