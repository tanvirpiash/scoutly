import "server-only";
import type { AuthSessionData, UserRole } from "@/types/auth";
import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "./auth";
import { migrateDb } from "./db/migrate";

/** Current panel session for server components, or null. Cached per request. */
export const getPanelSession = cache(async (): Promise<AuthSessionData | null> => {
  await migrateDb();
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  return {
    id: session.user.id,
    name: session.user.name,
    email: session.user.email,
    role: (session.user.role ?? "admin") as UserRole,
    expires_at: session.session.expiresAt,
  };
});
