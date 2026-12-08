import { createLeadSchema } from "@/lib/schema/leads/create";
import { updateLeadSchema } from "@/lib/schema/leads/update";
import { TRPCError } from "@trpc/server";
import { and, count, eq, exists, inArray, isNull, not, type SQL } from "drizzle-orm";
import * as v from "valibot";
import type { DbOrTx } from "../db";
import { leads, media, mediaPayableLeads, mediaPayables } from "../db/schema";
import { formInput, idsInput } from "../lib/input";
import { offsetOf, paginate, paginationInput } from "../lib/pagination";
import { orderByKey, searchAny } from "../lib/query";
import { readSheet, writeSheet, type Column } from "../lib/spreadsheet";
import { bdPhone, issuesByField, LEAD_RESULTS, LEAD_STATUSES, LEAD_TYPES, looseEnum, spreadsheetFile } from "../lib/validators";
import { syncLeadEarnings } from "../services/earnings";
import { runImport } from "../services/imports";
import { generateCode, loadPayableLines, serializeLead } from "../services/serializers";
import { adminProcedure, createTRPCRouter } from "../trpc";

type LeadRow = typeof leads.$inferSelect;
type LeadState = Pick<LeadRow, "status" | "result" | "verifiedAt" | "rejectedAt" | "wonAt" | "closedAt">;

/** Stamp verified/rejected/won/closed dates when status or result changes. */
function transitionDates(prev: LeadState | null, next: Pick<LeadRow, "status" | "result">) {
  const now = new Date();
  const out: Partial<LeadState> = {};
  if (prev?.status !== next.status) {
    out.verifiedAt = next.status === "Verified" ? now : null;
    out.rejectedAt = next.status === "Rejected" ? now : null;
  }
  if (prev?.result !== next.result) {
    out.wonAt = next.result === "Won" ? now : null;
    out.closedAt = next.result === "Lost" || next.result === "Closed" ? now : null;
  }
  return out;
}

/** Correlated subquery: a paid regular earning line exists for the outer `leads` row. */
function paidRegularLine(db: DbOrTx) {
  return db
    .select({ one: mediaPayableLeads.id })
    .from(mediaPayableLeads)
    .innerJoin(mediaPayables, eq(mediaPayables.id, mediaPayableLeads.mediaPayableId))
    .where(
      and(
        eq(mediaPayableLeads.leadId, leads.id),
        eq(mediaPayables.paymentType, "regular"),
        eq(mediaPayableLeads.paymentStatus, "Paid"),
      ),
    );
}

const leadSearch = (search?: string) =>
  searchAny(search, [leads.name, leads.phone, leads.uuid, leads.address, media.name, media.uuid]);

async function fetchLeads(
  tx: DbOrTx,
  where: SQL | undefined,
  opts: { orderBy?: SQL; limit?: number; offset?: number } = {},
) {
  let q = tx.select({ l: leads, m: media }).from(leads).leftJoin(media, eq(media.id, leads.mediaId)).where(where).$dynamic();
  if (opts.orderBy) q = q.orderBy(opts.orderBy);
  if (opts.limit !== undefined) q = q.limit(opts.limit).offset(opts.offset ?? 0);
  const rows = await q;
  const lines = await loadPayableLines(
    tx,
    rows.map((r) => r.l.id),
  );
  return rows.map(({ l, m }) => serializeLead(l, m, lines.get(l.id) ?? []));
}

const getLeadItem = async (tx: DbOrTx, id: number) => (await fetchLeads(tx, eq(leads.id, id)))[0];

async function assertMedia(tx: DbOrTx, mediaId: number) {
  const m = await tx.query.media.findFirst({ where: and(eq(media.id, mediaId), isNull(media.deletedAt)) });
  if (!m) throw new TRPCError({ code: "BAD_REQUEST", message: "Selected media does not exist." });
  return m;
}

const leadUuidTaken = async (tx: DbOrTx, code: string) =>
  !!(await tx.query.leads.findFirst({ where: eq(leads.uuid, code), columns: { id: true } }));

const listInput = v.object({
  ...paginationInput,
  type: v.optional(v.array(v.picklist(LEAD_TYPES))),
  status: v.optional(v.array(v.picklist(LEAD_STATUSES))),
  result: v.optional(v.array(v.picklist(LEAD_RESULTS))),
  payment_status: v.optional(v.picklist(["paid", "unpaid", "all", ""])),
  media_id: v.optional(v.pipe(v.union([v.number(), v.string()]), v.transform(Number), v.integer())),
});

type LeadItem = Awaited<ReturnType<typeof fetchLeads>>[number];

const LEAD_EXPORT_COLUMNS: Column<LeadItem>[] = [
  { header: "Lead ID", value: (l) => l.uuid },
  { header: "Media ID", value: (l) => l.media?.uuid },
  { header: "Media Name", value: (l) => l.media?.user.name },
  { header: "Media Contact", value: (l) => l.media?.user.phone },
  { header: "Lead Name", value: (l) => l.name },
  { header: "Lead Type", value: (l) => l.type },
  { header: "Lead Contact", value: (l) => l.phone },
  { header: "Lead Address", value: (l) => l.address },
  { header: "Lead Amount", value: (l) => Number(l.amount) },
  { header: "Payment Status", value: (l) => l.media_payable_leads[0]?.payment_status ?? "Unpaid" },
  { header: "Lead Status", value: (l) => l.status },
  { header: "Lead Result", value: (l) => l.result },
  { header: "Creation Date", value: (l) => l.created_at },
  { header: "Verification Date", value: (l) => l.verified_at },
  { header: "Rejection Date", value: (l) => l.rejected_at },
  { header: "Won Date", value: (l) => l.won_at },
  { header: "Lost/Closed Date", value: (l) => l.closed_at },
];

const LEAD_IMPORT_HEADERS = [
  "media_phone_number",
  "lead_name",
  "lead_type",
  "lead_contact_number",
  "lead_payment_amount",
  "lead_address",
] as const;

const leadImportRow = v.object({
  media_phone_number: bdPhone("media phone number"),
  lead_name: v.pipe(v.string("Lead name is required."), v.trim(), v.nonEmpty("Lead name is required.")),
  lead_type: looseEnum(LEAD_TYPES, "Lead type must be Buyer, Seller, Tenant or Landlord."),
  lead_contact_number: bdPhone("lead contact number"),
  lead_payment_amount: v.optional(v.pipe(v.string(), v.trim(), v.decimal("Amount must be a number."))),
  lead_address: v.pipe(v.string("Lead address is required."), v.trim(), v.nonEmpty("Lead address is required.")),
});

export const leadsRouter = createTRPCRouter({
  list: adminProcedure.input(listInput).query(async ({ ctx, input }) => {
    const where = and(
      isNull(leads.deletedAt),
      leadSearch(input.search),
      input.type?.length ? inArray(leads.type, input.type) : undefined,
      input.status?.length ? inArray(leads.status, input.status) : undefined,
      input.result?.length ? inArray(leads.result, input.result) : undefined,
      input.media_id ? eq(leads.mediaId, input.media_id) : undefined,
      input.payment_status === "paid"
        ? exists(paidRegularLine(ctx.db))
        : input.payment_status === "unpaid"
          ? not(exists(paidRegularLine(ctx.db)))
          : undefined,
    );
    const [[{ total }], data] = await Promise.all([
      ctx.db.select({ total: count() }).from(leads).leftJoin(media, eq(media.id, leads.mediaId)).where(where),
      fetchLeads(ctx.db, where, {
        orderBy: orderByKey(
          input.sort_by,
          input.sort_order,
          { id: leads.id, name: leads.name, created_at: leads.createdAt, amount: leads.amount },
          leads.id,
        ),
        limit: input.per_page,
        offset: offsetOf(input.page, input.per_page),
      }),
    ]);
    return paginate({ data, total, page: input.page, perPage: input.per_page, path: "/leads" });
  }),

  create: adminProcedure.input(createLeadSchema).mutation(async ({ ctx, input }) => {
    await assertMedia(ctx.db, input.media_id);
    const uuid = await generateCode("LEAD", (c) => leadUuidTaken(ctx.db, c));
    const status = input.status ?? "Pending";
    const result = input.result ?? "Pending";

    const id = await ctx.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(leads)
        .values({
          uuid,
          mediaId: input.media_id,
          type: input.type,
          name: input.name,
          phone: input.phone,
          address: input.address,
          status,
          result,
          amount: input.amount ?? "0",
          createdBy: ctx.user.id,
          ...transitionDates(null, { status, result }),
        })
        .returning();
      await syncLeadEarnings(tx, row);
      return row.id;
    });
    return { status: true, message: "Lead created successfully", data: await getLeadItem(ctx.db, id) };
  }),

  update: adminProcedure
    .input(v.object({ ...updateLeadSchema.entries, id: v.pipe(v.number(), v.integer(), v.minValue(1)) }))
    .mutation(async ({ ctx, input }) => {
      const prev = await ctx.db.query.leads.findFirst({ where: and(eq(leads.id, input.id), isNull(leads.deletedAt)) });
      if (!prev) throw new TRPCError({ code: "NOT_FOUND", message: "Lead not found." });
      await assertMedia(ctx.db, input.media_id);
      const status = input.status ?? prev.status;
      const result = input.result ?? prev.result;

      await ctx.db.transaction(async (tx) => {
        const [row] = await tx
          .update(leads)
          .set({
            mediaId: input.media_id,
            type: input.type,
            name: input.name,
            phone: input.phone,
            address: input.address,
            status,
            result,
            amount: input.amount ?? prev.amount,
            ...transitionDates(prev, { status, result }),
          })
          .where(eq(leads.id, input.id))
          .returning();
        await syncLeadEarnings(tx, row);
      });
      return { status: true, message: "Lead updated successfully", data: await getLeadItem(ctx.db, input.id) };
    }),

  export: adminProcedure
    .input(v.object({ id: idsInput, search: v.optional(v.string()) }))
    .mutation(async ({ ctx, input }) => {
      const where = and(isNull(leads.deletedAt), input.id?.length ? inArray(leads.id, input.id) : leadSearch(input.search));
      const rows = await fetchLeads(ctx.db, where, { orderBy: orderByKey("id", "asc", {}, leads.id) });
      const out = await writeSheet("leads-export", LEAD_EXPORT_COLUMNS, rows);
      return { status: true, message: `Exported ${rows.length} lead(s)`, ...out };
    }),

  importSample: adminProcedure.mutation(async () => {
    const sample: Record<(typeof LEAD_IMPORT_HEADERS)[number], string>[] = [
      {
        media_phone_number: "01711000001",
        lead_name: "Rahim Uddin",
        lead_type: "Buyer",
        lead_contact_number: "01811000002",
        lead_payment_amount: "1000",
        lead_address: "Flat 3B, Gulshan 2, Dhaka",
      },
    ];
    const out = await writeSheet(
      "leads-import-sample",
      LEAD_IMPORT_HEADERS.map((h) => ({ header: h, value: (r: (typeof sample)[number]) => r[h] })),
      sample,
    );
    return { status: true, message: "Sample file generated", ...out };
  }),

  import: adminProcedure.input(formInput(spreadsheetFile)).mutation(async ({ ctx, input }) => {
    const rows = await readSheet(input.file);
    return runImport(rows, async ({ values }) => {
      const parsed = v.safeParse(leadImportRow, { ...values, lead_payment_amount: values.lead_payment_amount || undefined });
      if (!parsed.success) return issuesByField(parsed.issues);
      const r = parsed.output;

      const owner = await ctx.db.query.media.findFirst({
        where: and(eq(media.phone, r.media_phone_number), isNull(media.deletedAt)),
        columns: { id: true },
      });
      if (!owner) return { media_phone_number: ["No media found with this phone number."] };

      const uuid = await generateCode("LEAD", (c) => leadUuidTaken(ctx.db, c));
      await ctx.db.insert(leads).values({
        uuid,
        mediaId: owner.id,
        name: r.lead_name,
        type: r.lead_type,
        phone: r.lead_contact_number,
        address: r.lead_address,
        amount: r.lead_payment_amount ?? "0",
        createdBy: ctx.user.id,
      });
      return null;
    });
  }),
});
