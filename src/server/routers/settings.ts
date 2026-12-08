import { saveAppSettingsSchema } from "@/lib/schema/settings/app";
import { savePaymentSettingsSchema } from "@/lib/schema/settings/payment";
import { isNull, sql } from "drizzle-orm";
import type { DbOrTx } from "../db";
import { settings } from "../db/schema";
import { adminProcedure, createTRPCRouter } from "../trpc";

async function upsertSettings(tx: DbOrTx, values: Record<string, string>, userId: string) {
  await tx
    .insert(settings)
    .values(Object.entries(values).map(([key, value]) => ({ key, value, createdBy: userId })))
    .onConflictDoUpdate({ target: settings.key, set: { value: sql`excluded.value`, updatedAt: new Date() } });
}

export const settingsRouter = createTRPCRouter({
  list: adminProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.select().from(settings).where(isNull(settings.deletedAt)).orderBy(settings.id);
    return {
      status: true,
      message: "Settings retrieved successfully",
      data: rows.map((r) => ({
        id: r.id,
        key: r.key,
        value: r.value,
        created_by: r.createdBy,
        deleted_at: r.deletedAt,
        deleted_by: r.deletedBy,
        created_at: r.createdAt,
        updated_at: r.updatedAt,
      })),
    };
  }),

  saveApp: adminProcedure.input(saveAppSettingsSchema).mutation(async ({ ctx, input }) => {
    await upsertSettings(ctx.db, input, ctx.user.id);
    return { status: true, message: "App settings saved successfully" };
  }),

  savePayment: adminProcedure.input(savePaymentSettingsSchema).mutation(async ({ ctx, input }) => {
    await upsertSettings(
      ctx.db,
      {
        bonus_payment_cycle: input.bonus_payment_cycle,
        bonus_payment_tenure: String(input.bonus_payment_tenure),
        lead_referral_payment: Number(input.lead_referral_payment).toFixed(2),
        lead_payment_tenure: input.lead_payment_tenure,
      },
      ctx.user.id,
    );
    return { status: true, message: "Payment settings saved successfully" };
  }),
});
