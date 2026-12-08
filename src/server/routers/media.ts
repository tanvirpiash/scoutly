import { createMediaSchema } from "@/lib/schema/media/create";
import { updateMediaSchema } from "@/lib/schema/media/update";
import { TRPCError } from "@trpc/server";
import { and, count, eq, inArray, isNull, ne, type SQL } from "drizzle-orm";
import * as v from "valibot";
import type { DbOrTx } from "../db";
import { files, media } from "../db/schema";
import { formInput, idInput, idsInput } from "../lib/input";
import { offsetOf, paginate, paginationInput } from "../lib/pagination";
import { orderByKey, parseDate, searchAny } from "../lib/query";
import { readSheet, writeSheet, type Column } from "../lib/spreadsheet";
import { saveUpload } from "../lib/storage";
import { bdPhone, DESIGNATIONS, issuesByField, looseEnum, MOBILE_BANKING, spreadsheetFile } from "../lib/validators";
import { runImport } from "../services/imports";
import { generateCode, loadMediaFiles, mediaStatsColumns, MEDIA_FILE_PURPOSES, serializeMedia } from "../services/serializers";
import { getBonusRule, getSettings } from "../services/settings";
import { adminProcedure, createTRPCRouter } from "../trpc";

const notDeleted = isNull(media.deletedAt);

const mediaSearch = (search?: string) =>
  searchAny(search, [media.name, media.phone, media.uuid, media.mobileBankingNumber, media.address]);

const uuidTaken = async (tx: DbOrTx, uuid: string, exceptId?: number) =>
  !!(await tx.query.media.findFirst({
    where: and(eq(media.uuid, uuid), notDeleted, exceptId ? ne(media.id, exceptId) : undefined),
    columns: { id: true },
  }));

const phoneTaken = async (tx: DbOrTx, phone: string, exceptId?: number) =>
  !!(await tx.query.media.findFirst({
    where: and(eq(media.phone, phone), notDeleted, exceptId ? ne(media.id, exceptId) : undefined),
    columns: { id: true },
  }));

/** Load full MediaItems (stats + files) matching `where`, with optional ordering/paging. */
async function fetchMedia(
  tx: DbOrTx,
  where: SQL | undefined,
  opts: { orderBy?: SQL; limit?: number; offset?: number } = {},
) {
  let q = tx.select({ m: media, ...mediaStatsColumns }).from(media).where(where).$dynamic();
  if (opts.orderBy) q = q.orderBy(opts.orderBy);
  if (opts.limit !== undefined) q = q.limit(opts.limit).offset(opts.offset ?? 0);
  const rows = await q;
  const [filesByMedia, bonusRule] = await Promise.all([
    loadMediaFiles(
      tx,
      rows.map((r) => r.m.id),
    ),
    getBonusRule(tx),
  ]);
  return rows.map(({ m, ...stats }) => serializeMedia(m, { stats, files: filesByMedia.get(m.id), bonusRule }));
}

async function getMediaItem(tx: DbOrTx, id: number) {
  const [item] = await fetchMedia(tx, eq(media.id, id));
  return item;
}

/** Store uploaded photo/NID images; a new upload replaces (soft-deletes) the previous one. */
async function storeMediaFiles(
  tx: DbOrTx,
  mediaId: number,
  userId: string,
  uploads: Partial<Record<(typeof MEDIA_FILE_PURPOSES)[number], Blob | undefined>>,
) {
  for (const purpose of MEDIA_FILE_PURPOSES) {
    const blob = uploads[purpose];
    if (!blob) continue;
    const saved = await saveUpload(`media/${mediaId}`, blob);
    await tx
      .update(files)
      .set({ deletedAt: new Date() })
      .where(
        and(eq(files.fileableType, "media"), eq(files.fileableId, mediaId), eq(files.purpose, purpose), isNull(files.deletedAt)),
      );
    await tx.insert(files).values({ ...saved, purpose, fileableType: "media", fileableId: mediaId, createdBy: userId });
  }
}

type MediaItem = Awaited<ReturnType<typeof fetchMedia>>[number];

const MEDIA_EXPORT_COLUMNS: Column<MediaItem>[] = [
  { header: "Media ID", value: (m) => m.uuid },
  { header: "Name", value: (m) => m.user.name },
  { header: "Phone", value: (m) => m.user.phone },
  { header: "Designation", value: (m) => m.designation },
  { header: "Mobile Banking", value: (m) => m.mobile_banking },
  { header: "Mobile Banking Number", value: (m) => m.mobile_banking_number },
  { header: "Address", value: (m) => m.address },
  { header: "NID Number", value: (m) => m.nid_number },
  { header: "Status", value: (m) => m.status },
  { header: "Joined At", value: (m) => m.joined_at },
  { header: "Maturity Date", value: (m) => m.maturity_date },
  { header: "Total Leads", value: (m) => m.total_leads_provided },
  { header: "Verified Leads", value: (m) => m.total_verified_leads },
  { header: "Successful Leads", value: (m) => m.total_successfull_leads },
  { header: "Verification Rate (%)", value: (m) => m.verification_rate },
  { header: "Success Rate (%)", value: (m) => m.success_rate },
  { header: "Total Amount Paid", value: (m) => m.total_amount_paid },
  { header: "Regular Payable", value: (m) => m.total_regular_payable_amount },
  { header: "Bonus Payable", value: (m) => m.total_receivable_bonus_amount },
];

/** Import sheet columns (normalized header -> validator). */
const mediaImportRow = v.object({
  name: v.pipe(v.string("Name is required."), v.trim(), v.nonEmpty("Name is required.")),
  uuid: v.optional(v.pipe(v.string(), v.trim())),
  phone: bdPhone(),
  designation: looseEnum(DESIGNATIONS, "Designation must be Security, Manager, Caretaker or Floating."),
  mobile_banking: looseEnum(MOBILE_BANKING, "Mobile banking must be bKash, Nagad, Rocket or Upay."),
  mobile_banking_number: bdPhone("mobile banking number"),
  address: v.pipe(v.string("Address is required."), v.trim(), v.nonEmpty("Address is required.")),
  joined_at: v.optional(v.string()),
  nid_number: v.optional(v.pipe(v.string(), v.trim(), v.regex(/^(\d{10}|\d{13}|\d{17})$/, "NID must be 10, 13 or 17 digits."))),
});

const MEDIA_IMPORT_HEADERS = ["name", "uuid", "phone", "designation", "mobile_banking", "mobile_banking_number", "address", "joined_at", "nid_number"];

export const mediaRouter = createTRPCRouter({
  list: adminProcedure.input(v.object({ ...paginationInput })).query(async ({ ctx, input }) => {
    const where = and(notDeleted, mediaSearch(input.search));
    const [[{ total }], data, { lead_referral_payment }] = await Promise.all([
      ctx.db.select({ total: count() }).from(media).where(where),
      fetchMedia(ctx.db, where, {
        orderBy: orderByKey(
          input.sort_by,
          input.sort_order,
          { id: media.id, name: media.name, uuid: media.uuid, joined_at: media.joinedAt, created_at: media.createdAt },
          media.id,
        ),
        limit: input.per_page,
        offset: offsetOf(input.page, input.per_page),
      }),
      getSettings(ctx.db, ["lead_referral_payment"]),
    ]);
    return {
      ...paginate({ data, total, page: input.page, perPage: input.per_page, path: "/media" }),
      lead_referral_payment: Number(lead_referral_payment),
    };
  }),

  byId: adminProcedure.input(idInput).query(async ({ ctx, input }) => {
    const item = await getMediaItem(ctx.db, input.id);
    if (!item || item.deleted_at) throw new TRPCError({ code: "NOT_FOUND", message: "Media not found." });
    return { status: true, message: "Media retrieved successfully", data: item };
  }),

  create: adminProcedure.input(formInput(createMediaSchema)).mutation(async ({ ctx, input }) => {
    if (await phoneTaken(ctx.db, input.phone)) {
      throw new TRPCError({ code: "CONFLICT", message: "A media with this phone number already exists." });
    }
    const uuid = await generateCode("MED", (c) => uuidTaken(ctx.db, c));

    const id = await ctx.db.transaction(async (tx) => {
      const [row] = await tx
        .insert(media)
        .values({
          uuid,
          name: input.name,
          phone: input.phone,
          designation: input.designation,
          mobileBanking: input.mobile_banking,
          mobileBankingNumber: input.mobile_banking_number,
          address: input.address,
          nidNumber: input.nid_number ?? null,
          createdBy: ctx.user.id,
        })
        .returning({ id: media.id });
      await storeMediaFiles(tx, row.id, ctx.user.id, input);
      return row.id;
    });
    return { status: true, message: "Media created successfully", data: await getMediaItem(ctx.db, id) };
  }),

  update: adminProcedure
    .input(
      formInput(
        v.object({
          ...updateMediaSchema.entries,
          id: v.pipe(v.unknown(), v.transform(Number), v.number(), v.integer(), v.minValue(1)),
        }),
      ),
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.query.media.findFirst({ where: and(eq(media.id, input.id), notDeleted) });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND", message: "Media not found." });
      if (await uuidTaken(ctx.db, input.uuid, input.id)) {
        throw new TRPCError({ code: "CONFLICT", message: "This Media ID is already used by another media." });
      }
      if (await phoneTaken(ctx.db, input.phone, input.id)) {
        throw new TRPCError({ code: "CONFLICT", message: "A media with this phone number already exists." });
      }

      await ctx.db.transaction(async (tx) => {
        await tx
          .update(media)
          .set({
            uuid: input.uuid,
            name: input.name,
            phone: input.phone,
            designation: input.designation,
            mobileBanking: input.mobile_banking,
            mobileBankingNumber: input.mobile_banking_number,
            address: input.address,
            nidNumber: input.nid_number ?? existing.nidNumber,
          })
          .where(eq(media.id, input.id));
        await storeMediaFiles(tx, input.id, ctx.user.id, input);
      });
      return { status: true, message: "Media updated successfully", data: await getMediaItem(ctx.db, input.id) };
    }),

  setStatus: adminProcedure
    .input(v.object({ id: v.pipe(v.number(), v.integer()), status: v.picklist(["active", "inactive"]) }))
    .mutation(async ({ ctx, input }) => {
      const [row] = await ctx.db
        .update(media)
        .set({ status: input.status === "active" ? "Active" : "Inactive" })
        .where(and(eq(media.id, input.id), notDeleted))
        .returning({ id: media.id });
      if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Media not found." });
      return {
        status: true,
        message: `Media ${input.status === "active" ? "activated" : "deactivated"} successfully`,
        data: await getMediaItem(ctx.db, input.id),
      };
    }),

  delete: adminProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db
      .update(media)
      .set({ deletedAt: new Date(), deletedBy: ctx.user.id })
      .where(and(eq(media.id, input.id), notDeleted))
      .returning({ id: media.id });
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Media not found." });
    return { status: true, message: "Media deleted successfully" };
  }),

  export: adminProcedure
    .input(v.object({ id: idsInput, search: v.optional(v.string()) }))
    .mutation(async ({ ctx, input }) => {
      const where = and(notDeleted, input.id?.length ? inArray(media.id, input.id) : mediaSearch(input.search));
      const rows = await fetchMedia(ctx.db, where, { orderBy: orderByKey("id", "asc", {}, media.id) });
      const out = await writeSheet("media-export", MEDIA_EXPORT_COLUMNS, rows);
      return { status: true, message: `Exported ${rows.length} media`, ...out };
    }),

  importSample: adminProcedure.mutation(async () => {
    const sample = [
      {
        name: "Abdul Karim",
        uuid: "",
        phone: "01711000001",
        designation: "Security",
        mobile_banking: "bKash",
        mobile_banking_number: "01711000001",
        address: "House 1, Road 2, Dhanmondi, Dhaka",
        joined_at: "2025-01-15",
        nid_number: "1234567890",
      },
    ];
    const out = await writeSheet(
      "media-import-sample",
      MEDIA_IMPORT_HEADERS.map((h) => ({ header: h, value: (r: (typeof sample)[number]) => r[h as keyof typeof r] })),
      sample,
    );
    return { status: true, message: "Sample file generated", ...out };
  }),

  import: adminProcedure.input(formInput(spreadsheetFile)).mutation(async ({ ctx, input }) => {
    const rows = await readSheet(input.file);
    const seenPhones = new Set<string>();
    const seenUuids = new Set<string>();

    return runImport(rows, async ({ values }) => {
      const parsed = v.safeParse(mediaImportRow, {
        ...values,
        uuid: values.uuid || undefined,
        joined_at: values.joined_at || undefined,
        nid_number: values.nid_number || undefined,
      });
      if (!parsed.success) return issuesByField(parsed.issues);
      const r = parsed.output;

      const errors: Record<string, string[]> = {};
      if (seenPhones.has(r.phone) || (await phoneTaken(ctx.db, r.phone))) errors.phone = ["Phone number already exists."];
      if (r.uuid && (seenUuids.has(r.uuid) || (await uuidTaken(ctx.db, r.uuid)))) errors.uuid = ["Media ID already exists."];
      const joinedAt = r.joined_at ? parseDate(r.joined_at) : new Date();
      if (!joinedAt) errors.joined_at = ["Joined date must be a valid date (YYYY-MM-DD)."];
      if (Object.keys(errors).length) return errors;

      const uuid = r.uuid || (await generateCode("MED", async (c) => seenUuids.has(c) || uuidTaken(ctx.db, c)));
      await ctx.db.insert(media).values({
        uuid,
        name: r.name,
        phone: r.phone,
        designation: r.designation,
        mobileBanking: r.mobile_banking,
        mobileBankingNumber: r.mobile_banking_number,
        address: r.address,
        joinedAt: joinedAt!,
        nidNumber: r.nid_number ?? null,
        createdBy: ctx.user.id,
      });
      seenPhones.add(r.phone);
      seenUuids.add(uuid);
      return null;
    });
  }),
});
