import * as v from "valibot";

const BD_PHONE = /^(?:\+?880|0)?1[1-9]\d{8}$/;

/** Same normalisation as the frontend schemas: everything becomes +8801XXXXXXXXX. */
export const normalizeBdPhone = (value: string) => {
  let cleaned = value.trim().replace(/^0/, "");
  if (!cleaned.startsWith("+880") && !cleaned.startsWith("880")) cleaned = "+880" + cleaned;
  else if (cleaned.startsWith("880")) cleaned = "+" + cleaned;
  return cleaned;
};

export const bdPhone = (label = "phone number") =>
  v.pipe(
    v.string(`Please enter ${label}.`),
    v.trim(),
    v.regex(BD_PHONE, "Must be a valid Bangladesh phone number."),
    v.transform(normalizeBdPhone),
  );

export const MOBILE_BANKING = ["bKash", "Nagad", "Rocket", "Upay"] as const;
export const DESIGNATIONS = ["Security", "Manager", "Caretaker", "Floating"] as const;
export const LEAD_TYPES = ["Buyer", "Seller", "Tenant", "Landlord"] as const;
export const LEAD_STATUSES = ["Pending", "Verified", "Rejected"] as const;
export const LEAD_RESULTS = ["Pending", "Won", "Lost", "Closed"] as const;

/** Case-insensitive picklist (spreadsheet input), returning the canonical spelling. */
export const looseEnum = <T extends readonly string[]>(options: T, message: string) =>
  v.pipe(
    v.string(message),
    v.trim(),
    v.transform((s) => options.find((o) => o.toLowerCase() === s.toLowerCase()) ?? s),
    v.picklist(options, message),
  );

export const SPREADSHEET_MIME: `${string}/${string}`[] = [
  "text/csv",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
];

export const spreadsheetFile = v.object({
  file: v.pipe(
    v.file("Please select a file."),
    v.mimeType(SPREADSHEET_MIME, "Please select a CSV or Excel file."),
    v.maxSize(1024 * 1024 * 4, "Please select a file smaller than 4 MB."),
  ),
});

/** Flatten valibot issues into { field: [messages] } for import error reports. */
export function issuesByField(issues: v.BaseIssue<unknown>[]) {
  const out: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path?.map((p) => String(p.key)).join(".") || "row";
    (out[key] ??= []).push(issue.message);
  }
  return out;
}
