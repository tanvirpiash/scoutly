import { date, InferOutput, object, optional, picklist, tuple } from "valibot";

export const paymentHistoryFilterSchema = object({
  paymentType: optional(picklist(["regular", "cash", "bonus", "all"], "Invalid type selected")),
  dateRange: tuple(
    [date("Please provide a valid start date"), date("Please provide a valid end date")],
    "Please provide exactly two dates for the date range",
  ),
});

export type paymentHistoryFilterType = InferOutput<typeof paymentHistoryFilterSchema>;
