import { sql } from "drizzle-orm";
import { leads, media, mediaPayableLeads, mediaPayables, payments } from "../db/schema";
import { adminProcedure, createTRPCRouter } from "../trpc";

export const dashboardRouter = createTRPCRouter({
  summary: adminProcedure.query(async ({ ctx }) => {
    const [[m], [l], [owed], [paid]] = await Promise.all([
      ctx.db.select({ total: sql<number>`count(*)::int` }).from(media).where(sql`${media.deletedAt} is null`),
      ctx.db
        .select({
          total: sql<number>`count(*)::int`,
          pending: sql<number>`count(*) filter (where ${leads.status} = 'Pending')::int`,
          verified: sql<number>`count(*) filter (where ${leads.status} = 'Verified')::int`,
          rejected: sql<number>`count(*) filter (where ${leads.status} = 'Rejected')::int`,
          won: sql<number>`count(*) filter (where ${leads.result} = 'Won')::int`,
          lost: sql<number>`count(*) filter (where ${leads.result} = 'Lost')::int`,
        })
        .from(leads)
        .where(sql`${leads.deletedAt} is null`),
      ctx.db
        .select({
          regular: sql<string>`coalesce(sum(${mediaPayableLeads.amount}) filter (where ${mediaPayables.paymentType} = 'regular'), 0)::numeric(14,2)::text`,
          bonus: sql<string>`coalesce(sum(${mediaPayableLeads.amount}) filter (where ${mediaPayables.paymentType} = 'bonus'), 0)::numeric(14,2)::text`,
        })
        .from(mediaPayableLeads)
        .innerJoin(mediaPayables, sql`${mediaPayables.id} = ${mediaPayableLeads.mediaPayableId}`)
        .where(sql`${mediaPayableLeads.paymentStatus} = 'Unpaid'`),
      ctx.db.select({ total: sql<string>`coalesce(sum(${payments.amount}), 0)::numeric(14,2)::text` }).from(payments),
    ]);

    return {
      status: true,
      message: "Dashboard data retrieved successfully",
      data: {
        total_media: m.total,
        total_leads: l.total,
        total_payable: owed.regular,
        already_spent: paid.total,
        cumulative_bonus: owed.bonus,
        pending_leads: l.pending,
        verified_leads: l.verified,
        rejected_leads: l.rejected,
        won_leads: l.won,
        lost_leads: l.lost,
      },
    };
  }),
});
