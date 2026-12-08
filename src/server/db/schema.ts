import { relations, sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

/* ------------------------------------------------------------------ */
/* Better Auth tables (admin panel users)                              */
/* ------------------------------------------------------------------ */

export const userRole = pgEnum("user_role", ["user", "admin", "superadmin"]);

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: userRole("role").notNull().default("admin"),
  phone: text("phone"),
  ...timestamps,
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    token: text("token").notNull().unique(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (t) => [index("account_user_id_idx").on(t.userId)],
);

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  ...timestamps,
});

/* ------------------------------------------------------------------ */
/* Domain                                                              */
/* ------------------------------------------------------------------ */

export const designation = pgEnum("designation", ["Security", "Manager", "Caretaker", "Floating"]);
export const mobileBanking = pgEnum("mobile_banking", ["bKash", "Nagad", "Rocket", "Upay"]);
export const mediaStatus = pgEnum("media_status", ["Active", "Inactive"]);
export const leadType = pgEnum("lead_type", ["Buyer", "Seller", "Tenant", "Landlord"]);
export const leadStatus = pgEnum("lead_status", ["Pending", "Verified", "Rejected"]);
export const leadResult = pgEnum("lead_result", ["Pending", "Won", "Lost", "Closed"]);
export const payableType = pgEnum("payable_type", ["regular", "bonus"]);
export const payableStatus = pgEnum("payable_status", ["open", "paid"]);
export const payableLeadStatus = pgEnum("payable_lead_status", ["Unpaid", "Paid"]);
export const paymentType = pgEnum("payment_type", ["Regular", "Cash", "Bonus"]);

/** Uploaded files. Polymorphic owner via (fileable_type, fileable_id). */
export const files = pgTable(
  "files",
  {
    id: serial("id").primaryKey(),
    purpose: text("purpose").notNull(), // photo | nid_front | nid_back | recording | cash_attachment
    path: text("path").notNull(), // relative to STORAGE_DIR
    originalName: text("original_name").notNull(),
    mimeType: text("mime_type").notNull(),
    size: integer("size").notNull(),
    extension: text("extension").notNull(),
    fileableId: integer("fileable_id").notNull(),
    fileableType: text("fileable_type").notNull(), // media | payment
    isViewed: boolean("is_viewed").notNull().default(false),
    extraData: jsonb("extra_data").$type<Record<string, unknown>>().notNull().default({}),
    createdBy: text("created_by"),
    updatedBy: text("updated_by"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("files_fileable_idx").on(t.fileableType, t.fileableId, t.purpose)],
);

/** Field agents who refer leads. They never sign in anywhere (there is no mobile app). */
export const media = pgTable(
  "media",
  {
    id: serial("id").primaryKey(),
    uuid: text("uuid").notNull(), // human readable code, e.g. MED171571
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    designation: designation("designation").notNull(),
    mobileBanking: mobileBanking("mobile_banking").notNull(),
    mobileBankingNumber: text("mobile_banking_number").notNull(),
    address: text("address").notNull(),
    status: mediaStatus("status").notNull().default("Active"),
    joinedAt: timestamp("joined_at", { withTimezone: true }).notNull().defaultNow(),
    nidNumber: text("nid_number"),
    createdBy: text("created_by"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedBy: text("deleted_by"),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("media_uuid_active_uq").on(t.uuid).where(sql`${t.deletedAt} is null`),
    uniqueIndex("media_phone_active_uq").on(t.phone).where(sql`${t.deletedAt} is null`),
  ],
);

export const leads = pgTable(
  "leads",
  {
    id: serial("id").primaryKey(),
    uuid: text("uuid").notNull().unique(),
    mediaId: integer("media_id")
      .notNull()
      .references(() => media.id),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    address: text("address").notNull(),
    type: leadType("type").notNull(),
    status: leadStatus("status").notNull().default("Pending"),
    result: leadResult("result").notNull().default("Pending"),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull().default("0"),
    note: text("note"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    rejectedAt: timestamp("rejected_at", { withTimezone: true }),
    wonAt: timestamp("won_at", { withTimezone: true }),
    /** Set when the result becomes Lost or Closed. */
    closedAt: timestamp("closed_at", { withTimezone: true }),
    createdBy: text("created_by"),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedBy: text("deleted_by"),
    ...timestamps,
  },
  (t) => [index("leads_media_idx").on(t.mediaId)],
);

/**
 * A batch of money owed to one media. There is at most one `open` payable per (media, type);
 * paying it (import or cash) closes it and the next earning opens a new one.
 */
export const mediaPayables = pgTable(
  "media_payables",
  {
    id: serial("id").primaryKey(),
    mediaId: integer("media_id")
      .notNull()
      .references(() => media.id),
    paymentType: payableType("payment_type").notNull(),
    status: payableStatus("status").notNull().default("open"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    uniqueIndex("media_payables_open_uq")
      .on(t.mediaId, t.paymentType)
      .where(sql`${t.status} = 'open'`),
  ],
);

/** One earning line: a lead's contribution to a payable. */
export const mediaPayableLeads = pgTable(
  "media_payable_leads",
  {
    id: serial("id").primaryKey(),
    leadId: integer("lead_id")
      .notNull()
      .references(() => leads.id),
    mediaPayableId: integer("media_payable_id")
      .notNull()
      .references(() => mediaPayables.id),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    paymentStatus: payableLeadStatus("payment_status").notNull().default("Unpaid"),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    paymentId: integer("payment_id"),
    ...timestamps,
  },
  (t) => [index("mpl_lead_idx").on(t.leadId), index("mpl_payable_idx").on(t.mediaPayableId)],
);

/** Money actually sent to a media. Feeds payment history, cash payments and totals. */
export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    mediaId: integer("media_id")
      .notNull()
      .references(() => media.id),
    paymentType: paymentType("payment_type").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    bankingType: text("banking_type"),
    bankingNumber: text("banking_number"),
    transactionId: text("transaction_id"),
    transactionDate: timestamp("transaction_date", { withTimezone: true }),
    mediaPayableId: integer("media_payable_id").references(() => mediaPayables.id),
    leadId: integer("lead_id").references(() => leads.id),
    remarks: text("remarks"),
    createdBy: text("created_by"),
    ...timestamps,
  },
  (t) => [index("payments_media_idx").on(t.mediaId), index("payments_type_idx").on(t.paymentType)],
);

/** Browser Web Push subscriptions of panel users (one per browser/device). */
export const pushSubscriptions = pgTable(
  "push_subscriptions",
  {
    id: serial("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    endpoint: text("endpoint").notNull().unique(),
    p256dh: text("p256dh").notNull(),
    auth: text("auth").notNull(),
    userAgent: text("user_agent"),
    ...timestamps,
  },
  (t) => [index("push_subscriptions_user_idx").on(t.userId)],
);

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  createdBy: text("created_by"),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
  deletedBy: text("deleted_by"),
  ...timestamps,
});

/* ------------------------------------------------------------------ */
/* Relations                                                           */
/* ------------------------------------------------------------------ */

export const mediaRelations = relations(media, ({ many }) => ({
  leads: many(leads),
  payables: many(mediaPayables),
  payments: many(payments),
}));

export const leadsRelations = relations(leads, ({ one, many }) => ({
  media: one(media, { fields: [leads.mediaId], references: [media.id] }),
  payableLeads: many(mediaPayableLeads),
}));

export const mediaPayablesRelations = relations(mediaPayables, ({ one, many }) => ({
  media: one(media, { fields: [mediaPayables.mediaId], references: [media.id] }),
  lines: many(mediaPayableLeads),
}));

export const mediaPayableLeadsRelations = relations(mediaPayableLeads, ({ one }) => ({
  lead: one(leads, { fields: [mediaPayableLeads.leadId], references: [leads.id] }),
  payable: one(mediaPayables, { fields: [mediaPayableLeads.mediaPayableId], references: [mediaPayables.id] }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  media: one(media, { fields: [payments.mediaId], references: [media.id] }),
  lead: one(leads, { fields: [payments.leadId], references: [leads.id] }),
}));
