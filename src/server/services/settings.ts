import { addMonths, addYears } from "date-fns";
import { inArray } from "drizzle-orm";
import type { DbOrTx } from "../db";
import { DEFAULT_SETTINGS } from "../db/migrate";
import { settings } from "../db/schema";

export type SettingKey =
  | "contact_number"
  | "whatsapp_number"
  | "conditions"
  | "bonus_payment_cycle"
  | "bonus_payment_tenure"
  | "lead_referral_payment"
  | "lead_payment_tenure";

export async function getSettings<K extends SettingKey>(tx: DbOrTx, keys: K[]): Promise<Record<K, string>> {
  const rows = await tx.select().from(settings).where(inArray(settings.key, keys));
  const out = {} as Record<K, string>;
  for (const k of keys) out[k] = rows.find((r) => r.key === k)?.value ?? DEFAULT_SETTINGS[k] ?? "";
  return out;
}

export interface BonusRule {
  cycle: "month" | "year";
  tenure: number;
}

export async function getBonusRule(tx: DbOrTx): Promise<BonusRule> {
  const s = await getSettings(tx, ["bonus_payment_cycle", "bonus_payment_tenure"]);
  return {
    cycle: s.bonus_payment_cycle === "month" ? "month" : "year",
    tenure: Math.max(1, Number.parseInt(s.bonus_payment_tenure, 10) || 1),
  };
}

/** A media becomes eligible for bonus payouts `tenure` months/years after joining. */
export const maturityDate = (joinedAt: Date, rule: BonusRule) =>
  rule.cycle === "month" ? addMonths(joinedAt, rule.tenure) : addYears(joinedAt, rule.tenure);
