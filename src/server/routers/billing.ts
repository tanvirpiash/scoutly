import { createCashPaymentSchema } from "@/lib/schema/billing/cash-payment/create";
import { TRPCError } from "@trpc/server";
import { endOfDay } from "date-fns";
import { and, count, eq, gte, inArray, isNull, lte, sql, type SQL } from "drizzle-orm";
import * as v from "valibot";
import type { DbOrTx } from "../db";
import { files, leads, media, mediaPayableLeads, mediaPayables, payments } from "../db/schema";
import { formInput, idsInput } from "../lib/input";
import { offsetOf, paginate, paginationInput } from "../lib/pagination";
import { orderByKey, parseDate, searchAny } from "../lib/query";
import { readSheet, writeSheet, type Column } from "../lib/spreadsheet";
import { fileUrl, saveUpload } from "../lib/storage";
import { bdPhone, issuesByField, looseEnum, MOBILE_BANKING, spreadsheetFile } from "../lib/validators";
import { settleLeadInCash, settlePayable, toCents, fromCents } from "../services/earnings";
import { runImport } from "../services/imports";
import { getBonusRule } from "../services/settings";
import { adminProcedure, createTRPCRouter } from "../trpc";

/* ------------------------------------------------------------------ */
/* Regular & bonus payables                                            */
/* ------------------------------------------------------------------ */

const payableType = v.picklist(["regular", "bonus"]);
type PayableType = v.InferOutput<typeof payableType>;

const unpaidSum = sql<string>`(select coalesce(sum(x.amount), 0) from ${mediaPayableLeads} x where x.media_payable_id = "media_payables"."id" and x.payment_status = 'Unpaid')`;

/** Open payables with something owed; bonus ones only once the media has matured. */
async function payablesWhere(tx: DbOrTx, type: PayableType, search?: string, mediaIds?: number[]) {
  let matured: SQL | undefined;
  if (type === "bonus") {
    const rule = await getBonusRule(tx);
    const unit = rule.cycle === "month" ? "months" : "years";
    matured = sql`${media.joinedAt} + make_interval(${sql.raw(unit)} => ${rule.tenure}) <= now()`;
  }
  return and(
    eq(mediaPayables.paymentType, type),
    eq(mediaPayables.status, "open"),
    isNull(media.deletedAt),
    sql`${unpaidSum} > 0`,
    matured,
    mediaIds?.length ? inArray(media.id, mediaIds) : searchAny(search, [media.name, media.uuid, media.phone, media.mobileBankingNumber]),
  );
}

const payableRowSelect = {
  media_payable_id: mediaPayables.id,
  media_id: media.id,
  media_name: media.name,
  media_uuid: media.uuid,
  mobile_banking: media.mobileBanking,
  mobile_banking_number: media.mobileBankingNumber,
  amount: sql<number>`${unpaidSum}::float8`,
};

type PayableRow = { media_uuid: string; media_name: string; mobile_banking: string; mobile_banking_number: string; amount: number };

const payableExportColumns = (type: PayableType): Column<PayableRow>[] => {
  const p = type === "regular" ? "Upfront" : "Bonus";
  return [
    { header: "Media ID", value: (r) => r.media_uuid },
    { header: "Media Name", value: (r) => r.media_name },
    { header: "Media Mobile Banking Type", value: (r) => r.mobile_banking },
    { header: "Media Mobile Banking Number", value: (r) => r.mobile_banking_number },
    { header: `${p} Payment Amount`, value: (r) => r.amount },
    { header: `${p} Transaction Number`, value: () => "" },
    { header: `${p} Payment Date`, value: () => "" },
  ];
};

const paymentImportRow = (prefix: "upfront" | "bonus") =>
  v.object({
    media_id: v.pipe(v.string("Media ID is required."), v.trim(), v.nonEmpty("Media ID is required.")),
    media_mobile_banking_type: looseEnum(MOBILE_BANKING, "Banking type must be bKash, Nagad, Rocket or Upay."),
    media_mobile_banking_number: bdPhone("mobile banking number"),
    [`${prefix}_payment_amount`]: v.pipe(v.string("Amount is required."), v.trim(), v.decimal("Amount must be a number.")),
    [`${prefix}_transaction_number`]: v.pipe(
      v.string("Transaction number is required."),
      v.trim(),
      v.nonEmpty("Transaction number is required."),
    ),
    [`${prefix}_payment_date`]: v.pipe(v.string("Payment date is required."), v.trim(), v.nonEmpty("Payment date is required.")),
  });

const payablesRouter = createTRPCRouter({
  list: adminProcedure.input(v.object({ ...paginationInput, payment_type: payableType })).query(async ({ ctx, input }) => {
    const where = await payablesWhere(ctx.db, input.payment_type, input.search);
    const base = () => ctx.db.select(payableRowSelect).from(mediaPayables).innerJoin(media, eq(media.id, mediaPayables.mediaId));
    const [[{ total }], data] = await Promise.all([
      ctx.db.select({ total: count() }).from(mediaPayables).innerJoin(media, eq(media.id, mediaPayables.mediaId)).where(where),
      base()
        .where(where)
        .orderBy(orderByKey(input.sort_by, input.sort_order, { id: mediaPayables.id, media_name: media.name }, mediaPayables.id))
        .limit(input.per_page)
        .offset(offsetOf(input.page, input.per_page)),
    ]);
    return paginate({ data, total, page: input.page, perPage: input.per_page, path: `/billing/${input.payment_type}-payment` });
  }),

  export: adminProcedure
    .input(v.object({ payment_type: payableType, media_id: idsInput, search: v.optional(v.string()) }))
    .mutation(async ({ ctx, input }) => {
      const where = await payablesWhere(ctx.db, input.payment_type, input.search, input.media_id);
      const rows = await ctx.db
        .select(payableRowSelect)
        .from(mediaPayables)
        .innerJoin(media, eq(media.id, mediaPayables.mediaId))
        .where(where)
        .orderBy(mediaPayables.id);
      const out = await writeSheet(`${input.payment_type}-payments`, payableExportColumns(input.payment_type), rows);
      return { status: true, message: `Exported ${rows.length} payable(s)`, ...out };
    }),

  import: adminProcedure
    .input(
      formInput(
        v.object({ ...spreadsheetFile.entries, payment_type: payableType }),
      ),
    )
    .mutation(async ({ ctx, input }) => {
      const type = input.payment_type;
      const prefix = type === "regular" ? "upfront" : "bonus";
      const schema = paymentImportRow(prefix);
      const rows = await readSheet(input.file);
      const seenTxn = new Set<string>();

      return runImport(rows, async ({ values }) => {
        const parsed = v.safeParse(schema, values);
        if (!parsed.success) return issuesByField(parsed.issues);
        const r = parsed.output as Record<string, string>;
        const amount = r[`${prefix}_payment_amount`];
        const txn = r[`${prefix}_transaction_number`];
        const date = parseDate(r[`${prefix}_payment_date`]);
        if (!date) return { [`${prefix}_payment_date`]: ["Payment date must be a valid date (YYYY-MM-DD)."] };

        const m = await ctx.db.query.media.findFirst({ where: and(eq(media.uuid, r.media_id), isNull(media.deletedAt)) });
        if (!m) return { media_id: ["No media found with this Media ID."] };

        const dup =
          seenTxn.has(txn) ||
          !!(await ctx.db.query.payments.findFirst({ where: eq(payments.transactionId, txn), columns: { id: true } }));
        if (dup) return { [`${prefix}_transaction_number`]: ["This transaction number has already been recorded."] };

        try {
          await ctx.db.transaction((tx) =>
            settlePayable(tx, {
              mediaId: m.id,
              type,
              amount,
              bankingType: r.media_mobile_banking_type,
              bankingNumber: r.media_mobile_banking_number,
              transactionId: txn,
              transactionDate: date,
              userId: ctx.user.id,
            }),
          );
        } catch (e) {
          if (e instanceof TRPCError) return { [`${prefix}_payment_amount`]: [e.message] };
          throw e;
        }
        seenTxn.add(txn);
        return null;
      });
    }),
});

/* ------------------------------------------------------------------ */
/* Cash payments                                                       */
/* ------------------------------------------------------------------ */

async function fetchCashPayments(tx: DbOrTx, where: SQL | undefined, opts: { orderBy?: SQL; limit?: number; offset?: number } = {}) {
  let q = tx
    .select({ p: payments, m: media, leadUuid: leads.uuid })
    .from(payments)
    .innerJoin(media, eq(media.id, payments.mediaId))
    .leftJoin(leads, eq(leads.id, payments.leadId))
    .where(where)
    .$dynamic();
  if (opts.orderBy) q = q.orderBy(opts.orderBy);
  if (opts.limit !== undefined) q = q.limit(opts.limit).offset(opts.offset ?? 0);
  const rows = await q;

  const ids = rows.map((r) => r.p.id);
  const attachments = ids.length
    ? await tx
        .select()
        .from(files)
        .where(and(eq(files.fileableType, "payment"), inArray(files.fileableId, ids), isNull(files.deletedAt)))
    : [];

  return rows.map(({ p, m, leadUuid }) => {
    const att = attachments.find((f) => f.fileableId === p.id);
    return {
      transaction_id: p.id,
      media_id: m.id,
      media_uuid: m.uuid,
      media_name: m.name,
      media_phone_number: m.phone,
      lead_id: p.leadId ?? 0,
      lead_uuid: leadUuid ?? "",
      amount: p.amount,
      payment_method: "Cash",
      paid_at: p.transactionDate,
      remarks: p.remarks,
      attachment_url: att ? fileUrl(att.path) : null,
    };
  });
}

const cashWhere = (search?: string, ids?: number[]) =>
  and(
    eq(payments.paymentType, "Cash"),
    ids?.length ? inArray(payments.id, ids) : searchAny(search, [media.name, media.uuid, media.phone, leads.uuid, payments.remarks]),
  );

type CashRow = Awaited<ReturnType<typeof fetchCashPayments>>[number];
const CASH_EXPORT_COLUMNS: Column<CashRow>[] = [
  { header: "Transaction ID", value: (r) => r.transaction_id },
  { header: "Media ID", value: (r) => r.media_uuid },
  { header: "Media Name", value: (r) => r.media_name },
  { header: "Media Contact Number", value: (r) => r.media_phone_number },
  { header: "Lead ID", value: (r) => r.lead_uuid },
  { header: "Payment Amount", value: (r) => Number(r.amount) },
  { header: "Remarks", value: (r) => r.remarks },
  { header: "Payment Date", value: (r) => r.paid_at },
];

const cashRouter = createTRPCRouter({
  list: adminProcedure.input(v.object({ ...paginationInput })).query(async ({ ctx, input }) => {
    const where = cashWhere(input.search);
    const [[{ total }], data] = await Promise.all([
      ctx.db
        .select({ total: count() })
        .from(payments)
        .innerJoin(media, eq(media.id, payments.mediaId))
        .leftJoin(leads, eq(leads.id, payments.leadId))
        .where(where),
      fetchCashPayments(ctx.db, where, {
        orderBy: orderByKey(input.sort_by, input.sort_order, { id: payments.id, amount: payments.amount }, payments.id),
        limit: input.per_page,
        offset: offsetOf(input.page, input.per_page),
      }),
    ]);
    return paginate({ data, total, page: input.page, perPage: input.per_page, path: "/billing/cash-payment" });
  }),

  create: adminProcedure.input(formInput(createCashPaymentSchema)).mutation(async ({ ctx, input }) => {
    const mediaId = Number(input.media_id);
    const leadId = Number(input.lead_id);
    const lead = await ctx.db.query.leads.findFirst({ where: and(eq(leads.id, leadId), isNull(leads.deletedAt)) });
    if (!lead || lead.mediaId !== mediaId) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "The selected lead does not belong to the selected media." });
    }
    if (lead.status !== "Verified") throw new TRPCError({ code: "BAD_REQUEST", message: "Only verified leads can be paid." });
    if (toCents(input.amount) <= 0) throw new TRPCError({ code: "BAD_REQUEST", message: "Amount must be greater than 0." });

    const paymentId = await ctx.db.transaction(async (tx) => {
      const now = new Date();
      const [p] = await tx
        .insert(payments)
        .values({
          mediaId,
          leadId,
          paymentType: "Cash",
          amount: fromCents(toCents(input.amount)),
          transactionDate: now,
          remarks: input.remarks || null,
          createdBy: ctx.user.id,
        })
        .returning({ id: payments.id });
      await tx.update(payments).set({ transactionId: `CASH-${p.id}` }).where(eq(payments.id, p.id));
      await settleLeadInCash(tx, leadId, p.id, now);
      if (input.file) {
        const saved = await saveUpload(`payments/${p.id}`, input.file);
        await tx
          .insert(files)
          .values({ ...saved, purpose: "cash_attachment", fileableType: "payment", fileableId: p.id, createdBy: ctx.user.id });
      }
      return p.id;
    });

    const [data] = await fetchCashPayments(ctx.db, eq(payments.id, paymentId));
    return { status: true, message: "Cash payment recorded successfully", data };
  }),

  export: adminProcedure
    .input(v.object({ transaction_id: idsInput, search: v.optional(v.string()) }))
    .mutation(async ({ ctx, input }) => {
      const rows = await fetchCashPayments(ctx.db, cashWhere(input.search, input.transaction_id), { orderBy: sql`${payments.id}` });
      const out = await writeSheet("cash-payments", CASH_EXPORT_COLUMNS, rows);
      return { status: true, message: `Exported ${rows.length} cash payment(s)`, ...out };
    }),
});

/* ------------------------------------------------------------------ */
/* Payment history                                                     */
/* ------------------------------------------------------------------ */

const historyFilter = {
  payment_type: v.optional(v.picklist(["regular", "cash", "bonus", "all", ""])),
  date_range: v.optional(v.array(v.string())),
};

const TYPE_MAP = { regular: "Regular", cash: "Cash", bonus: "Bonus" } as const;

function historyWhere(input: { payment_type?: string; date_range?: string[]; search?: string; id?: number[] }) {
  const type = input.payment_type && input.payment_type in TYPE_MAP ? TYPE_MAP[input.payment_type as keyof typeof TYPE_MAP] : null;
  const from = parseDate(input.date_range?.[0]);
  const to = parseDate(input.date_range?.[1]);
  return and(
    type ? eq(payments.paymentType, type) : undefined,
    from ? gte(payments.transactionDate, from) : undefined,
    to ? lte(payments.transactionDate, endOfDay(to)) : undefined,
    input.id?.length ? inArray(payments.id, input.id) : searchAny(input.search, [media.name, media.uuid, payments.transactionId]),
  );
}

const historyRowSelect = {
  id: payments.id,
  media_id: media.id,
  media_uuid: media.uuid,
  media_name: media.name,
  banking_type: sql<string>`coalesce(${payments.bankingType}, 'Cash')`,
  mobile_banking_number: sql<string>`coalesce(${payments.bankingNumber}, ${media.mobileBankingNumber})`,
  paid_amount: sql<string>`${payments.amount}::text`,
  transaction_id: sql<string>`coalesce(${payments.transactionId}, '')`,
  transaction_date: payments.transactionDate,
  payment_type: payments.paymentType,
};

interface HistoryRow {
  media_uuid: string;
  media_name: string;
  banking_type: string;
  mobile_banking_number: string;
  paid_amount: string;
  transaction_id: string;
  transaction_date: Date | null;
  payment_type: string;
}

const HISTORY_EXPORT_COLUMNS: Column<HistoryRow>[] = [
  { header: "Media ID", value: (r) => r.media_uuid },
  { header: "Media Name", value: (r) => r.media_name },
  { header: "Banking Type", value: (r) => r.banking_type },
  { header: "Mobile Banking Number", value: (r) => r.mobile_banking_number },
  { header: "Paid Amount", value: (r) => Number(r.paid_amount) },
  { header: "Transaction ID", value: (r) => r.transaction_id },
  { header: "Transaction Date", value: (r) => r.transaction_date },
  { header: "Payment Type", value: (r) => r.payment_type },
];

const historyRouter = createTRPCRouter({
  list: adminProcedure.input(v.object({ ...paginationInput, ...historyFilter })).query(async ({ ctx, input }) => {
    const where = historyWhere(input);
    const [[{ total }], data] = await Promise.all([
      ctx.db.select({ total: count() }).from(payments).innerJoin(media, eq(media.id, payments.mediaId)).where(where),
      ctx.db
        .select(historyRowSelect)
        .from(payments)
        .innerJoin(media, eq(media.id, payments.mediaId))
        .where(where)
        .orderBy(
          orderByKey(
            input.sort_by,
            input.sort_order,
            { id: payments.id, transaction_date: payments.transactionDate, amount: payments.amount },
            payments.id,
          ),
        )
        .limit(input.per_page)
        .offset(offsetOf(input.page, input.per_page)),
    ]);
    return paginate({ data, total, page: input.page, perPage: input.per_page, path: "/billing/payment-history" });
  }),

  export: adminProcedure
    .input(v.object({ ...historyFilter, id: idsInput, search: v.optional(v.string()) }))
    .mutation(async ({ ctx, input }) => {
      const rows = await ctx.db
        .select(historyRowSelect)
        .from(payments)
        .innerJoin(media, eq(media.id, payments.mediaId))
        .where(historyWhere(input))
        .orderBy(payments.id);
      const out = await writeSheet("payment-history", HISTORY_EXPORT_COLUMNS, rows);
      return { status: true, message: `Exported ${rows.length} payment(s)`, ...out };
    }),
});

export const billingRouter = createTRPCRouter({
  payables: payablesRouter,
  cash: cashRouter,
  history: historyRouter,
});
