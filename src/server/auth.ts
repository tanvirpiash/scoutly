import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { hashPassword } from "better-auth/crypto";
import { nextCookies } from "better-auth/next-js";
import { count, eq, ne } from "drizzle-orm";
import { db, type DbOrTx } from "./db";
import * as schema from "./db/schema";

/** Production URL on Vercel when BETTER_AUTH_URL isn't set; also trust this deployment's own URLs (previews). */
const vercelUrl = (host?: string) => (host ? `https://${host}` : undefined);
const baseURL =
  process.env.BETTER_AUTH_URL ??
  vercelUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
  vercelUrl(process.env.VERCEL_URL);
const trustedOrigins = [
  vercelUrl(process.env.VERCEL_URL),
  vercelUrl(process.env.VERCEL_BRANCH_URL),
  vercelUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL),
].filter((o): o is string => !!o);

export const auth = betterAuth({
  baseURL,
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  // The panel only signs in/out; everything else is managed in-app. Closing these also keeps the
  // public demo account from being changed or locked by visitors.
  disabledPaths: [
    "/sign-up/email",
    "/change-password",
    "/set-password",
    "/change-email",
    "/update-user",
    "/delete-user",
    "/request-password-reset",
    "/reset-password",
  ],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 5, // matches the login form; registration enforces 8
    // Public sign-up is off: admins are created through `auth.register` (see createPanelUser).
    disableSignUp: true,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // refresh once a day
  },
  user: {
    additionalFields: {
      role: { type: "string", required: false, defaultValue: "admin", input: false },
      phone: { type: "string", required: false, input: false },
    },
  },
  // Must be last: lets server actions set the session cookie.
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
export type PanelRole = "user" | "admin" | "superadmin";

/** Number of panel users, optionally ignoring one email (the public demo account). */
export async function countPanelUsers(tx: DbOrTx = db, excludeEmail?: string) {
  const [row] = await tx
    .select({ n: count() })
    .from(schema.user)
    .where(excludeEmail ? ne(schema.user.email, excludeEmail) : undefined);
  return row?.n ?? 0;
}

/**
 * Create an admin-panel user with an email/password credential, bypassing the disabled public
 * sign-up endpoint. Writes the same rows Better Auth's own sign-up would.
 */
export async function createPanelUser(input: { name: string; email: string; password: string; role: PanelRole }) {
  const email = input.email.toLowerCase();
  const existing = await db.query.user.findFirst({ where: eq(schema.user.email, email) });
  if (existing) throw new Error("An account with this email already exists.");

  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(input.password);
  await db.transaction(async (tx) => {
    await tx.insert(schema.user).values({ id, name: input.name, email, role: input.role, emailVerified: false });
    await tx.insert(schema.account).values({
      id: crypto.randomUUID(),
      accountId: id,
      providerId: "credential",
      userId: id,
      password: passwordHash,
    });
  });
  return { id, name: input.name, email, role: input.role };
}
