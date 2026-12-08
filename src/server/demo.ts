import { hashPassword } from "better-auth/crypto";
import { and, eq } from "drizzle-orm";
import { createPanelUser } from "./auth";
import { db } from "./db";
import { DEFAULT_SETTINGS } from "./db/migrate";
import {
  account,
  files,
  leads,
  media,
  mediaPayableLeads,
  mediaPayables,
  payments,
  settings,
  user,
} from "./db/schema";
import { deletePrefix, saveBuffer } from "./lib/storage";
import { openPayable, settleLeadInCash, settlePayable, syncLeadEarnings, fromCents } from "./services/earnings";

/**
 * Portfolio demo: a public "Try the demo" login plus realistic sample data, reset nightly by a
 * Vercel Cron job (`/api/cron/reset-demo`) so visitors can click around freely.
 */
export const demoConfig = () => ({
  enabled: process.env.DEMO_MODE !== "off",
  email: (process.env.DEMO_EMAIL ?? "demo@scoutly.dev").toLowerCase(),
  password: process.env.DEMO_PASSWORD ?? "scoutly-demo",
  name: "Demo Admin",
});

export const isDemoUser = (email?: string | null) =>
  demoConfig().enabled && !!email && email.toLowerCase() === demoConfig().email;

/** Create the demo admin, or reset its name/role/password if a visitor changed anything. */
export async function ensureDemoUser() {
  const cfg = demoConfig();
  const existing = await db.query.user.findFirst({ where: eq(user.email, cfg.email) });
  if (!existing) {
    await createPanelUser({ name: cfg.name, email: cfg.email, password: cfg.password, role: "admin" });
    return;
  }
  await db.update(user).set({ name: cfg.name, role: "admin" }).where(eq(user.id, existing.id));
  await db
    .update(account)
    .set({ password: await hashPassword(cfg.password) })
    .where(and(eq(account.userId, existing.id), eq(account.providerId, "credential")));
}

/* ------------------------------------------------------------------ */
/* Sample data                                                         */
/* ------------------------------------------------------------------ */

/** Small deterministic PRNG so every reset produces the same demo. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MEDIA = [
  ["Abdul Karim", "Security", "bKash", "House 12, Road 5, Dhanmondi, Dhaka"],
  ["Rahima Begum", "Caretaker", "Nagad", "Block C, Mirpur 10, Dhaka"],
  ["Jamal Uddin", "Manager", "Rocket", "Sector 7, Uttara, Dhaka"],
  ["Shirin Akter", "Caretaker", "bKash", "Road 27, Gulshan 1, Dhaka"],
  ["Mizanur Rahman", "Security", "Upay", "Banani DOHS, Dhaka"],
  ["Nasrin Sultana", "Floating", "bKash", "Mohammadpur, Dhaka"],
  ["Habibur Rahman", "Security", "Nagad", "Bashundhara R/A, Dhaka"],
  ["Farzana Yasmin", "Manager", "bKash", "Agrabad, Chattogram"],
  ["Kamrul Hasan", "Floating", "Rocket", "Zindabazar, Sylhet"],
  ["Sumaiya Islam", "Caretaker", "Nagad", "Khilgaon, Dhaka"],
  ["Rafiqul Islam", "Security", "bKash", "Wari, Dhaka"],
  ["Tania Ahmed", "Manager", "Upay", "Baridhara, Dhaka"],
] as const;

const LEAD_NAMES = [
  "Arif Hossain", "Nusrat Jahan", "Tanvir Alam", "Sadia Rahman", "Imran Kabir", "Mehjabin Chowdhury",
  "Rakib Hasan", "Farhana Akter", "Sabbir Ahmed", "Lamia Haque", "Zahid Hasan", "Tasnim Ferdous",
  "Mahmudul Hasan", "Afroza Khatun", "Shakil Ahmed", "Ruma Akter", "Nazmul Huda", "Shamima Nasrin",
];
const AREAS = ["Gulshan 2", "Banani", "Dhanmondi 27", "Uttara Sector 4", "Bashundhara Block D", "Mirpur DOHS", "Lalmatia", "Baridhara J Block"];
const LEAD_TYPES = ["Buyer", "Seller", "Tenant", "Landlord"] as const;

const DAY = 24 * 60 * 60 * 1000;
const daysAgo = (now: number, d: number) => new Date(now - d * DAY);
const phone = (n: number) => `+88017${String(10000000 + n * 7919).slice(-8)}`;

/** A short, real, playable WAV (a little melody) so the Voice Notes player has something to play. */
function demoWav(seed: number, seconds = 3) {
  const rate = 8000;
  const samples = rate * seconds;
  const buf = Buffer.alloc(44 + samples * 2);
  buf.write("RIFF", 0);
  buf.writeUInt32LE(36 + samples * 2, 4);
  buf.write("WAVEfmt ", 8);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(rate, 24);
  buf.writeUInt32LE(rate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write("data", 36);
  buf.writeUInt32LE(samples * 2, 40);
  const notes = [262, 294, 330, 349, 392, 440, 494, 523];
  const noteLen = rate / 4;
  for (let i = 0; i < samples; i++) {
    const freq = notes[(Math.floor(i / noteLen) + seed) % notes.length];
    const env = Math.min(1, (i % noteLen) / 200) * Math.max(0, 1 - (i % noteLen) / noteLen);
    buf.writeInt16LE(Math.round(Math.sin((2 * Math.PI * freq * i) / rate) * 9000 * env), 44 + i * 2);
  }
  return buf;
}

/** Wipe all business data and files, then load the sample data set. Panel users are kept. */
export async function resetDemoData() {
  const now = Date.now();
  const rand = rng(20261208);
  const pick = <T,>(xs: readonly T[]) => xs[Math.floor(rand() * xs.length)];

  // 1. wipe (children first)
  await db.delete(mediaPayableLeads);
  await db.delete(payments);
  await db.delete(mediaPayables);
  await db.delete(files);
  await db.delete(leads);
  await db.delete(media);
  await db.delete(settings);
  for (const prefix of ["media/", "payments/", "exports/"]) await deletePrefix(prefix);

  await ensureDemoUser();
  const demo = await db.query.user.findFirst({ where: eq(user.email, demoConfig().email) });

  // 2. settings: referral fee 500, bonus after 6 months
  await db.insert(settings).values(
    Object.entries({ ...DEFAULT_SETTINGS, bonus_payment_cycle: "month", bonus_payment_tenure: "6" }).map(
      ([key, value]) => ({ key, value }),
    ),
  );

  // 3. media, joined between 3 weeks and 2 years ago (so some are past bonus maturity)
  const mediaRows = await db
    .insert(media)
    .values(
      MEDIA.map(([name, designation, bank, address], i) => ({
        uuid: `MED${String(100231 + i * 7307).slice(0, 6)}`,
        name,
        phone: phone(i + 1),
        designation,
        mobileBanking: bank,
        mobileBankingNumber: phone(i + 1),
        address,
        status: i === 10 ? ("Inactive" as const) : ("Active" as const),
        joinedAt: daysAgo(now, 20 + Math.round((i / MEDIA.length) * 700)),
        nidNumber: String(1990000000 + i * 104729).slice(0, 10),
        createdBy: demo?.id,
      })),
    )
    .returning();

  // 4. leads in every state; earnings follow from the business rules
  let leadNo = 0;
  for (const m of mediaRows) {
    const count = 2 + Math.floor(rand() * 5);
    for (let k = 0; k < count; k++) {
      leadNo++;
      const created = Math.round(5 + rand() * 170);
      const roll = rand();
      const status = roll < 0.2 ? "Pending" : roll < 0.32 ? "Rejected" : "Verified";
      const r2 = rand();
      const result =
        status !== "Verified" ? (status === "Rejected" ? "Lost" : "Pending") : r2 < 0.35 ? "Won" : r2 < 0.5 ? "Lost" : "Pending";
      const amount = result === "Won" ? String((5 + Math.floor(rand() * 30)) * 500) : "0";
      await db.transaction(async (tx) => {
        const [lead] = await tx
          .insert(leads)
          .values({
            uuid: `LEAD${String(300001 + leadNo * 131).slice(0, 6)}`,
            mediaId: m.id,
            name: pick(LEAD_NAMES),
            phone: phone(100 + leadNo),
            address: `${pick(AREAS)}, Dhaka`,
            type: pick(LEAD_TYPES),
            status,
            result,
            amount,
            createdBy: demo?.id,
            createdAt: daysAgo(now, created),
            verifiedAt: status === "Verified" ? daysAgo(now, created - 2) : null,
            rejectedAt: status === "Rejected" ? daysAgo(now, created - 3) : null,
            wonAt: result === "Won" ? daysAgo(now, Math.max(1, created - 20)) : null,
            closedAt: result === "Lost" ? daysAgo(now, Math.max(1, created - 10)) : null,
          })
          .returning();
        await syncLeadEarnings(tx, lead);
      });
    }
  }

  // 5. payment history: settle regular payables for half the media, bonuses for one matured media,
  //    and pay a couple of leads in cash
  for (const [i, m] of mediaRows.entries()) {
    if (i % 2 === 1) continue;
    const open = await openPayable(db, m.id, "regular");
    if (!open || open.cents === 0) continue;
    const date = daysAgo(now, 3 + i * 4);
    await db.transaction((tx) =>
      settlePayable(tx, {
        mediaId: m.id,
        type: "regular",
        amount: fromCents(open.cents),
        bankingType: m.mobileBanking,
        bankingNumber: m.mobileBankingNumber,
        transactionId: `TXN${8800120 + i * 37}`,
        transactionDate: date,
        userId: demo?.id ?? "demo",
      }),
    );
  }
  const matured = mediaRows.filter((m) => now - m.joinedAt.getTime() > 200 * DAY);
  if (matured[0]) {
    const open = await openPayable(db, matured[0].id, "bonus");
    if (open && open.cents > 0) {
      await db.transaction((tx) =>
        settlePayable(tx, {
          mediaId: matured[0].id,
          type: "bonus",
          amount: fromCents(open.cents),
          bankingType: matured[0].mobileBanking,
          bankingNumber: matured[0].mobileBankingNumber,
          transactionId: `BTX${5510040}`,
          transactionDate: daysAgo(now, 9),
          userId: demo?.id ?? "demo",
        }),
      );
    }
  }
  const cashCandidates = await db
    .select({ leadId: mediaPayableLeads.leadId, mediaId: mediaPayables.mediaId, amount: mediaPayableLeads.amount })
    .from(mediaPayableLeads)
    .innerJoin(mediaPayables, eq(mediaPayables.id, mediaPayableLeads.mediaPayableId))
    .where(and(eq(mediaPayables.paymentType, "regular"), eq(mediaPayableLeads.paymentStatus, "Unpaid")))
    .limit(2);
  for (const [i, c] of cashCandidates.entries()) {
    const paidAt = daysAgo(now, 2 + i);
    await db.transaction(async (tx) => {
      const [p] = await tx
        .insert(payments)
        .values({
          mediaId: c.mediaId,
          leadId: c.leadId,
          paymentType: "Cash",
          amount: c.amount,
          transactionDate: paidAt,
          remarks: i === 0 ? "Paid at the Gulshan office" : "Handed over during site visit",
          createdBy: demo?.id,
        })
        .returning({ id: payments.id });
      await tx.update(payments).set({ transactionId: `CASH-${p.id}` }).where(eq(payments.id, p.id));
      await settleLeadInCash(tx, c.leadId, p.id, paidAt);
    });
  }

  // 6. voice notes (short generated clips), some still unplayed
  for (const [i, m] of mediaRows.slice(0, 6).entries()) {
    const n = 1 + (i % 3);
    for (let k = 0; k < n; k++) {
      const name = `voice-note-${k + 1}.wav`;
      const data = demoWav(i * 3 + k, 2 + ((i + k) % 3));
      const key = await saveBuffer(`media/${m.id}/recordings`, name, data, "audio/wav");
      await db.insert(files).values({
        purpose: "recording",
        path: key,
        originalName: name,
        mimeType: "audio/wav",
        size: data.byteLength,
        extension: "wav",
        fileableType: "media",
        fileableId: m.id,
        isViewed: k > 0 || i > 3,
        extraData: { duration: String(2 + ((i + k) % 3)) },
        createdBy: demo?.id,
        createdAt: daysAgo(now, 1 + i * 2 + k),
      });
    }
  }

  return { media: mediaRows.length, leads: leadNo };
}
