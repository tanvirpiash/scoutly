import {
  blob,
  InferOutput,
  maxLength,
  maxSize,
  mimeType,
  nonEmpty,
  object,
  optional,
  pipe,
  regex,
  string,
} from "valibot";

export const createCashPaymentSchema = object({
  media_id: pipe(
    string("Please select media ID."),
    nonEmpty("Please select media ID."),
    regex(/^\d+$/, "Media ID must contain only numbers."),
  ),
  lead_id: pipe(
    string("Please select lead ID."),
    nonEmpty("Please select lead ID."),
    regex(/^\d+$/, "Lead ID must contain only numbers."),
  ),
  amount: pipe(
    string("Please enter amount."),
    nonEmpty("Please enter amount."),
    regex(/^\d+(\.\d{1,2})?$/, "Amount must be a valid number with up to 2 decimal places."),
  ),
  remarks: pipe(string("Please enter remarks."), maxLength(500, "Remarks must not exceed 500 characters.")),
  file: optional(
    pipe(
      blob("Please select an attachment."),
      mimeType(
        ["image/jpeg", "image/png", "application/pdf"],
        "Please select an image (JPEG, PNG, GIF, WebP) or PDF file.",
      ),
      maxSize(1024 * 1024 * 2, "Please select a file smaller than 2 MB."),
    ),
  ),
});

export type createCashPaymentType = InferOutput<typeof createCashPaymentSchema>;
