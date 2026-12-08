import type { SheetRow } from "../lib/spreadsheet";

export type RowErrors = Record<string, string[]>;

/**
 * Process spreadsheet rows one by one. `handle` returns field errors for a rejected row or null
 * when the row was stored; a thrown Error is reported against the whole row.
 * Produces the `{ success_count, failed_rows, failed_count, error_count }` shape the UI expects.
 */
export async function runImport(rows: SheetRow[], handle: (row: SheetRow) => Promise<RowErrors | null>) {
  const failed_rows: { row: number; values: Record<string, string>; errors: RowErrors }[] = [];
  let success_count = 0;

  for (const row of rows) {
    let errors: RowErrors | null;
    try {
      errors = await handle(row);
    } catch (e) {
      errors = { row: [e instanceof Error ? e.message : "Unexpected error"] };
    }
    if (errors) failed_rows.push({ row: row.row, values: row.values, errors });
    else success_count++;
  }

  const error_count = failed_rows.reduce((n, r) => n + Object.values(r.errors).flat().length, 0);
  return {
    status: true,
    message:
      rows.length === 0
        ? "The file has no data rows."
        : `Imported ${success_count} of ${rows.length} row(s)${failed_rows.length ? `, ${failed_rows.length} rejected` : ""}.`,
    success_count,
    failed_rows,
    failed_count: failed_rows.length,
    error_count,
  };
}
