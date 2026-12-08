import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import type { DbOrTx } from "../db";
import { files, leads, media, mediaPayableLeads, mediaPayables, payments } from "../db/schema";
import { fileUrl } from "../lib/storage";
import { maturityDate, type BonusRule } from "./settings";

type MediaRow = typeof media.$inferSelect;
type FileRow = typeof files.$inferSelect;
type LeadRow = typeof leads.$inferSelect;

export const MEDIA_FILE_PURPOSES = ["photo", "nid_front", "nid_back"] as const;

export function serializeFile(f: FileRow) {
  return {
    id: f.id,
    purpose: f.purpose,
    // The UI uses `path` as the file's URL (as the old API did); never expose the storage path.
    path: fileUrl(f.path),
    original_name: f.originalName,
    mime_type: f.mimeType,
    size: f.size,
    extension: f.extension,
    fileable_id: f.fileableId,
    fileable_type: f.fileableType,
    created_by: f.createdBy,
    updated_by: f.updatedBy,
    is_viewed: (f.isViewed ? 1 : 0) as 0 | 1,
    deleted_at: f.deletedAt,
    deleted_by: null,
    created_at: f.createdAt,
    updated_at: f.updatedAt,
    extra_data: f.extraData,
    url: fileUrl(f.path),
  };
}

/**
 * Outer `media.id`, fully qualified. Interpolating `${media.id}` renders a bare "id" in a
 * single-table select, which inside a subquery resolves to the *inner* table's id.
 */
const MEDIA_ID = sql.raw(`"media"."id"`);

/** Per-media aggregate columns, as correlated subqueries keyed on the outer media row. */
export const mediaStatsColumns = {
  totalLeads: sql<number>`(select count(*)::int from ${leads} l where l.media_id = ${MEDIA_ID} and l.deleted_at is null)`,
  verifiedLeads: sql<number>`(select count(*)::int from ${leads} l where l.media_id = ${MEDIA_ID} and l.deleted_at is null and l.status = 'Verified')`,
  wonLeads: sql<number>`(select count(*)::int from ${leads} l where l.media_id = ${MEDIA_ID} and l.deleted_at is null and l.result = 'Won')`,
  totalPaid: sql<string>`(select coalesce(sum(p.amount), 0)::text from ${payments} p where p.media_id = ${MEDIA_ID})`,
  regularPayable: sql<string>`(select coalesce(sum(x.amount), 0)::text from ${mediaPayableLeads} x join ${mediaPayables} mp on mp.id = x.media_payable_id where mp.media_id = ${MEDIA_ID} and mp.payment_type = 'regular' and x.payment_status = 'Unpaid')`,
  bonusPayable: sql<string>`(select coalesce(sum(x.amount), 0)::text from ${mediaPayableLeads} x join ${mediaPayables} mp on mp.id = x.media_payable_id where mp.media_id = ${MEDIA_ID} and mp.payment_type = 'bonus' and x.payment_status = 'Unpaid')`,
  unreadRecordings: sql<number>`(select count(*)::int from ${files} f where f.fileable_type = 'media' and f.fileable_id = ${MEDIA_ID} and f.purpose = 'recording' and f.deleted_at is null and f.is_viewed = false)`,
};

export type MediaStats = { [K in keyof typeof mediaStatsColumns]: (typeof mediaStatsColumns)[K]["_"]["type"] };

/** Latest photo / NID images for each media id. */
export async function loadMediaFiles(tx: DbOrTx, mediaIds: number[]) {
  const byMedia = new Map<number, Partial<Record<(typeof MEDIA_FILE_PURPOSES)[number], FileRow>>>();
  if (mediaIds.length === 0) return byMedia;
  const rows = await tx
    .select()
    .from(files)
    .where(
      and(
        eq(files.fileableType, "media"),
        inArray(files.fileableId, mediaIds),
        inArray(files.purpose, [...MEDIA_FILE_PURPOSES]),
        isNull(files.deletedAt),
      ),
    )
    .orderBy(files.id);
  for (const f of rows) {
    const entry = byMedia.get(f.fileableId) ?? {};
    entry[f.purpose as (typeof MEDIA_FILE_PURPOSES)[number]] = f; // later rows (newer) win
    byMedia.set(f.fileableId, entry);
  }
  return byMedia;
}

const rate = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 10000) / 100 : 0);

/** MediaItem as defined in src/types/media/record-list.ts. Stats are optional (zeros when absent). */
export function serializeMedia(
  m: MediaRow,
  opts: { stats?: MediaStats; files?: Partial<Record<(typeof MEDIA_FILE_PURPOSES)[number], FileRow>>; bonusRule?: BonusRule } = {},
) {
  const s = opts.stats;
  const f = opts.files ?? {};
  return {
    id: m.id,
    user_id: m.id,
    uuid: m.uuid,
    designation: m.designation,
    mobile_banking: m.mobileBanking,
    mobile_banking_number: m.mobileBankingNumber,
    address: m.address,
    status: m.status,
    joined_at: m.joinedAt,
    nid_number: m.nidNumber ?? "",
    deleted_at: m.deletedAt,
    deleted_by: null,
    created_at: m.createdAt,
    updated_at: m.updatedAt,
    nid_front: f.nid_front ? serializeFile(f.nid_front) : null,
    nid_back: f.nid_back ? serializeFile(f.nid_back) : null,
    photo: f.photo ? serializeFile(f.photo) : null,
    total_amount_paid: Number(s?.totalPaid ?? 0),
    total_regular_payable_amount: Number(s?.regularPayable ?? 0),
    total_receivable_bonus_amount: Number(s?.bonusPayable ?? 0),
    maturity_date: opts.bonusRule ? maturityDate(m.joinedAt, opts.bonusRule) : null,
    verification_rate: rate(s?.verifiedLeads ?? 0, s?.totalLeads ?? 0),
    success_rate: rate(s?.wonLeads ?? 0, s?.totalLeads ?? 0),
    total_leads_provided: s?.totalLeads ?? 0,
    total_verified_leads: s?.verifiedLeads ?? 0,
    total_successfull_leads: s?.wonLeads ?? 0,
    user: {
      id: m.id,
      name: m.name,
      email: null,
      phone: m.phone,
      role: "media",
      email_verified_at: null,
      deleted_at: m.deletedAt,
      deleted_by: null,
      created_at: m.createdAt,
      updated_at: m.updatedAt,
    },
    unread_recordings_count: s?.unreadRecordings ?? 0,
  };
}

export type SerializedMedia = ReturnType<typeof serializeMedia>;

type PayableLine = {
  id: number;
  leadId: number;
  mediaPayableId: number;
  paymentStatus: "Paid" | "Unpaid";
  paidAt: Date | null;
  payableType: "regular" | "bonus";
};

/** LeadItem as defined in src/types/leads/record-list.ts. */
export function serializeLead(l: LeadRow, m: MediaRow | null, lines: PayableLine[]) {
  return {
    id: l.id,
    media_id: l.mediaId,
    name: l.name,
    uuid: l.uuid,
    phone: l.phone,
    address: l.address,
    type: l.type,
    status: l.status,
    result: l.result,
    amount: l.amount,
    note: l.note,
    verified_at: l.verifiedAt,
    won_at: l.wonAt,
    rejected_at: l.rejectedAt,
    closed_at: l.closedAt,
    deleted_at: l.deletedAt,
    deleted_by: null,
    created_at: l.createdAt,
    updated_at: l.updatedAt,
    media: m ? serializeMedia(m) : null,
    // Regular line first: the leads table reads index 0 as "the" payment status.
    media_payable_leads: [...lines]
      .sort((a, b) => (a.payableType === b.payableType ? 0 : a.payableType === "regular" ? -1 : 1))
      .map((x) => ({
        id: x.id,
        lead_id: x.leadId,
        media_payable_id: x.mediaPayableId,
        payment_status: x.paymentStatus,
        paid_at: x.paidAt,
        media_payable: { id: x.mediaPayableId, payment_type: x.payableType },
      })),
  };
}

export async function loadPayableLines(tx: DbOrTx, leadIds: number[]) {
  const byLead = new Map<number, PayableLine[]>();
  if (leadIds.length === 0) return byLead;
  const rows = await tx
    .select({
      id: mediaPayableLeads.id,
      leadId: mediaPayableLeads.leadId,
      mediaPayableId: mediaPayableLeads.mediaPayableId,
      paymentStatus: mediaPayableLeads.paymentStatus,
      paidAt: mediaPayableLeads.paidAt,
      payableType: mediaPayables.paymentType,
    })
    .from(mediaPayableLeads)
    .innerJoin(mediaPayables, eq(mediaPayables.id, mediaPayableLeads.mediaPayableId))
    .where(inArray(mediaPayableLeads.leadId, leadIds));
  for (const r of rows) byLead.set(r.leadId, [...(byLead.get(r.leadId) ?? []), r]);
  return byLead;
}

/** Random human-readable code like MED171571 that is not yet used in `table.uuid`. */
export async function generateCode(prefix: "MED" | "LEAD", exists: (code: string) => Promise<boolean>) {
  for (let i = 0; i < 20; i++) {
    const code = `${prefix}${Math.floor(100000 + Math.random() * 900000)}`;
    if (!(await exists(code))) return code;
  }
  throw new Error(`Could not allocate a unique ${prefix} code`);
}
