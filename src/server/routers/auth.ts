import { registrationSchema } from "@/lib/schema/registration";
import { TRPCError } from "@trpc/server";
import { countPanelUsers, createPanelUser } from "../auth";
import { demoConfig, ensureDemoUser, isDemoUser } from "../demo";
import { createTRPCRouter, publicProcedure } from "../trpc";

export const authRouter = createTRPCRouter({
  /** Current panel user, or null. */
  me: publicProcedure.query(({ ctx }) => ctx.user),

  /** Whether the public portfolio demo is on (shows "Try the demo" on the login page). */
  demoAvailable: publicProcedure.query(() => demoConfig().enabled),

  /**
   * Make sure the demo admin exists with its known password, and return the credentials so the
   * browser can sign in with them. They are public by design (shown in the README).
   */
  prepareDemo: publicProcedure.mutation(async () => {
    const cfg = demoConfig();
    if (!cfg.enabled) throw new TRPCError({ code: "NOT_FOUND", message: "The demo is not available." });
    await ensureDemoUser();
    return { email: cfg.email, password: cfg.password };
  }),

  /**
   * Create an admin account. The very first account may self-register (bootstrap) and becomes
   * superadmin; after that only a signed-in admin/superadmin can register new admins.
   */
  register: publicProcedure.input(registrationSchema).mutation(async ({ ctx, input }) => {
    // The public demo account doesn't count: the owner can still bootstrap after visitors tried the demo.
    const isFirstUser = (await countPanelUsers(ctx.db, demoConfig().enabled ? demoConfig().email : undefined)) === 0;
    const isAdmin = ctx.user?.role === "admin" || ctx.user?.role === "superadmin";
    if (isDemoUser(ctx.user?.email)) {
      throw new TRPCError({ code: "FORBIDDEN", message: "The demo account can't create accounts." });
    }
    if (!isFirstUser && !isAdmin) {
      throw new TRPCError({ code: "FORBIDDEN", message: "Only an administrator can register new accounts." });
    }
    try {
      await createPanelUser({
        name: input.name,
        email: input.email,
        password: input.password,
        role: isFirstUser ? "superadmin" : "admin",
      });
    } catch (e) {
      throw new TRPCError({ code: "CONFLICT", message: e instanceof Error ? e.message : "Registration failed." });
    }
    return { status: true, message: "Account created successfully" };
  }),
});
