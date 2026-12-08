import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { auth, type PanelRole } from "./auth";
import { db } from "./db";
import { migrateDb } from "./db/migrate";

export async function createTRPCContext(opts: { headers: Headers }) {
  await migrateDb();
  const session = await auth.api.getSession({ headers: opts.headers });
  return {
    db,
    headers: opts.headers,
    session: session?.session ?? null,
    user: session ? { ...session.user, role: (session.user.role ?? "admin") as PanelRole } : null,
  };
}

export type TRPCContext = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    const issues =
      error.cause && "issues" in error.cause && Array.isArray(error.cause.issues)
        ? (error.cause.issues as { message: string }[])
        : null;
    return {
      ...shape,
      // Validation errors: a readable sentence ("Please enter media name. ...") instead of the raw issue dump.
      message: issues?.length ? [...new Set(issues.map((i) => i.message))].join(" ") : shape.message,
      data: {
        ...shape.data,
        // Standard Schema (valibot) issues, flattened to { field: [messages] }.
        fieldErrors: issues ? flattenIssues(issues) : null,
      },
    };
  },
});

function flattenIssues(issues: { message: string; path?: ReadonlyArray<PropertyKey | { key: PropertyKey }> }[]) {
  const out: Record<string, string[]> = {};
  for (const issue of issues) {
    const key =
      issue.path?.map((p) => (typeof p === "object" && p !== null && "key" in p ? String(p.key) : String(p))).join(".") ||
      "_";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}

export const createCallerFactory = t.createCallerFactory;
export const createTRPCRouter = t.router;

export const publicProcedure = t.procedure;

/** Any signed-in admin-panel user with an admin role. */
export const adminProcedure = t.procedure.use(({ ctx, next }) => {
  if (!ctx.user || !ctx.session) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Please sign in." });
  }
  if (ctx.user.role !== "admin" && ctx.user.role !== "superadmin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Admin access required." });
  }
  return next({ ctx: { ...ctx, user: ctx.user, session: ctx.session } });
});
