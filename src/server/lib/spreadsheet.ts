import ExcelJS from "exceljs";
import { Readable } from "node:stream";
import { fileUrl, saveBuffer } from "./storage";

/** "Upfront Payment Date" -> "upfront_payment_date" */
export const normalizeHeader = (h: string) =>
  h
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  if (typeof value === "object") {
    if ("result" in value) return cellToString(value.result as ExcelJS.CellValue);
    if ("text" in value) return String(value.text);
    if ("richText" in value) return value.richText.map((r) => r.text).join("");
    return "";
  }
  return String(value).trim();
}

export interface SheetRow {
  /** 1-based spreadsheet row number (header is row 1). */
  row: number;
  values: Record<string, string>;
}

/** Read the first worksheet of a CSV/XLSX upload into rows keyed by normalized header. */
export async function readSheet(file: Blob): Promise<SheetRow[]> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const workbook = new ExcelJS.Workbook();
  const name = file instanceof File ? file.name.toLowerCase() : "";
  const isCsv = file.type === "text/csv" || name.endsWith(".csv");

  const sheet = isCsv
    ? await workbook.csv.read(Readable.from(buffer))
    : (await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer), workbook.worksheets[0]);
  if (!sheet) return [];

  let headers: string[] = [];
  const rows: SheetRow[] = [];
  sheet.eachRow({ includeEmpty: false }, (r, rowNumber) => {
    const cells = (r.values as ExcelJS.CellValue[]).slice(1).map(cellToString);
    if (headers.length === 0) {
      headers = cells.map(normalizeHeader);
      return;
    }
    if (cells.every((c) => c === "")) return;
    const values: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h) values[h] = cells[i] ?? "";
    });
    rows.push({ row: rowNumber, values });
  });
  return rows;
}

export interface Column<T> {
  header: string;
  value: (row: T) => string | number | Date | null | undefined;
  width?: number;
}

/** Write an .xlsx into storage/exports and return its URL. */
export async function writeSheet<T>(baseName: string, columns: Column<T>[], rows: T[]) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet(baseName.slice(0, 31));
  sheet.columns = columns.map((c) => ({ header: c.header, width: c.width ?? 22 }));
  sheet.getRow(1).font = { bold: true };
  for (const row of rows) sheet.addRow(columns.map((c) => c.value(row) ?? ""));
  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `${baseName}.xlsx`;
  const relPath = await saveBuffer("exports", filename, new Uint8Array(buffer as ArrayBuffer));
  return { file_url: fileUrl(relPath), filename };
}
