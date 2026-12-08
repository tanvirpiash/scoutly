import { TRPCError } from "@trpc/server";
import { and, eq, inArray } from "drizzle-orm";
import type { DbOrTx } from "../db";
import { leads, mediaPayableLeads, mediaPayables, payments } from "../db/schema";
import { getSettings } from "./settings";

type Lead = typeof leads.$inferSelect;
type PayableType = "regular" | "bonus";

export const toCents = (amount: string | number) => Math.round(Number(amount) * 100);
export const fromCents = (cents: number) => (cents / 100).toFixed(2);

async function openPayableId(tx: DbOrTx, mediaId: number, type: PayableType) {
  const existing = await tx.query.mediaPayables.findFirst({
    where: and(eq(mediaPayables.mediaId, mediaId), eq(mediaPayables.paymentType, type), eq(mediaPayables.status, "open")),
  });
  if (existing) return existing.id;
  const [created] = await tx
    .insert(mediaPayables)
    .values({ mediaId, paymentType: type, status: "open" })
    .returning({ id: mediaPayables.id });
  return created.id;
}

/**
 * Bring a lead's earning lines in line with its current state. Call inside the same transaction
 * that changed the lead.
 *
 * - Regular: a Verified lead earns the `lead_referral_payment` setting (rate frozen at verification).
 * - Bonus: a Won lead earns its own `amount`.
 * Unpaid lines are added, moved (media changed), re-priced (bonus amount changed) or removed;
 * paid lines are never touched.
 */
export async function syncLeadEarnings(tx: DbOrTx, lead: Lead) {
  const lines = await tx
    .select({
      id: mediaPayableLeads.id,
      amount: mediaPayableLeads.amount,
      paymentStatus: mediaPayableLeads.paymentStatus,
      type: mediaPayables.paymentType,
      mediaId: mediaPayables.mediaId,
    })
    .from(mediaPayableLeads)
    .innerJoin(mediaPayables, eq(mediaPayables.id, mediaPayableLeads.mediaPayableId))
    .where(eq(mediaPayableLeads.leadId, lead.id));

  const alive = !lead.deletedAt;

  const reconcile = async (type: PayableType, shouldEarn: boolean, amount: () => Promise<string> | string) => {
    const line = lines.find((l) => l.type === type);
    if (line?.paymentStatus === "Paid") return;

    if (!shouldEarn) {
      if (line) await tx.delete(mediaPayableLeads).where(eq(mediaPayableLeads.id, line.id));
      return;
    }

    const wanted = await amount();
    if (line && line.mediaId === lead.mediaId && toCents(line.amount) === toCents(wanted)) return;
    if (line) await tx.delete(mediaPayableLeads).where(eq(mediaPayableLeads.id, line.id));

    const payableId = await openPayableId(tx, lead.mediaId, type);
    await tx.insert(mediaPayableLeads).values({ leadId: lead.id, mediaPayableId: payableId, amount: wanted });
  };

  const regularLine = lines.find((l) => l.type === "regular");
  await reconcile("regular", alive && lead.status === "Verified", async () =>
    // Keep the rate the lead was verified at when only the media changes.
    regularLine ? regularLine.amount : (await getSettings(tx, ["lead_referral_payment"])).lead_referral_payment,
  );
  await reconcile("bonus", alive && lead.result === "Won" && toCents(lead.amount) > 0, () => lead.amount);
}

/** Sum of unpaid lines on a media's open payable of the given type. */
export async function openPayable(tx: DbOrTx, mediaId: number, type: PayableType) {
  const payable = await tx.query.mediaPayables.findFirst({
    where: and(eq(mediaPayables.mediaId, mediaId), eq(mediaPayables.paymentType, type), eq(mediaPayables.status, "open")),
    with: { lines: true },
  });
  if (!payable) return null;
  const unpaid = payable.lines.filter((l) => l.paymentStatus === "Unpaid");
  const cents = unpaid.reduce((s, l) => s + toCents(l.amount), 0);
  return { payable, unpaidLineIds: unpaid.map((l) => l.id), cents };
}

/** Settle a media's whole open payable (regular/bonus import). */
export async function settlePayable(
  tx: DbOrTx,
  opts: {
    mediaId: number;
    type: PayableType;
    amount: string;
    bankingType: string;
    bankingNumber: string;
    transactionId: string;
    transactionDate: Date;
    userId: string;
  },
) {
  const open = await openPayable(tx, opts.mediaId, opts.type);
  if (!open || open.cents === 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: `No outstanding ${opts.type} payable for this media.` });
  }
  if (open.cents !== toCents(opts.amount)) {
    throw new TRPCError({
      code: "BAD_REQUEST",
      message: `Amount ${opts.amount} does not match the outstanding payable ${fromCents(open.cents)}.`,
    });
  }

  const [payment] = await tx
    .insert(payments)
    .values({
      mediaId: opts.mediaId,
      paymentType: opts.type === "regular" ? "Regular" : "Bonus",
      amount: fromCents(open.cents),
      bankingType: opts.bankingType,
      bankingNumber: opts.bankingNumber,
      transactionId: opts.transactionId,
      transactionDate: opts.transactionDate,
      mediaPayableId: open.payable.id,
      createdBy: opts.userId,
    })
    .returning();

  await tx
    .update(mediaPayableLeads)
    .set({ paymentStatus: "Paid", paidAt: opts.transactionDate, paymentId: payment.id })
    .where(inArray(mediaPayableLeads.id, open.unpaidLineIds));
  await tx
    .update(mediaPayables)
    .set({ status: "paid", paidAt: opts.transactionDate })
    .where(eq(mediaPayables.id, open.payable.id));
  return payment;
}

/** Mark one lead's unpaid regular earning as paid by a cash payment. */
export async function settleLeadInCash(tx: DbOrTx, leadId: number, paymentId: number, paidAt: Date) {
  const [line] = await tx
    .select({ id: mediaPayableLeads.id, paymentStatus: mediaPayableLeads.paymentStatus })
    .from(mediaPayableLeads)
    .innerJoin(mediaPayables, eq(mediaPayables.id, mediaPayableLeads.mediaPayableId))
    .where(and(eq(mediaPayableLeads.leadId, leadId), eq(mediaPayables.paymentType, "regular")));
  if (!line) throw new TRPCError({ code: "BAD_REQUEST", message: "This lead has no referral payable." });
  if (line.paymentStatus === "Paid") throw new TRPCError({ code: "BAD_REQUEST", message: "This lead has already been paid." });
  await tx
    .update(mediaPayableLeads)
    .set({ paymentStatus: "Paid", paidAt, paymentId })
    .where(eq(mediaPayableLeads.id, line.id));
}
