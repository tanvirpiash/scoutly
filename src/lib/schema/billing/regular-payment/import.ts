import { file, InferOutput, maxSize, mimeType, pipe, object } from "valibot";

export const importRegularPaymentSchema = object({
  file: pipe(
    file("Please select a file."),
    mimeType(
      ["text/csv", "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"],
      "Please select a CSV or Excel file.",
    ),
    maxSize(1024 * 1024 * 4, "Please select a file smaller than 4 MB."),
  ),
});

export type importRegularPaymenttype = InferOutput<typeof importRegularPaymentSchema>;
