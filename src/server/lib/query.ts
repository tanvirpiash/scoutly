import { asc, desc, ilike, or, type AnyColumn, type SQL } from "drizzle-orm";

/** ILIKE '%term%' over several columns, with LIKE wildcards in the term escaped. */
export function searchAny(term: string | undefined, columns: (AnyColumn | SQL)[]) {
  const t = term?.trim();
  if (!t) return undefined;
  const pattern = `%${t.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
  return or(...columns.map((c) => ilike(c as AnyColumn, pattern)));
}

/** Map a client sort key to a whitelisted column; unknown keys fall back to `fallback`. */
export function orderByKey(
  sortBy: string | undefined,
  sortOrder: "asc" | "desc" | undefined,
  allowed: Record<string, AnyColumn | SQL>,
  fallback: AnyColumn | SQL,
) {
  const col = (sortBy && allowed[sortBy]) || fallback;
  return sortOrder === "desc" ? desc(col) : asc(col);
}

/** Parse YYYY-MM-DD (or anything Date understands) into a Date, or null. */
export function parseDate(value: string | undefined | null): Date | null {
  if (!value) return null;
  const d = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00`) : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
