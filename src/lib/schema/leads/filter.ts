import { array, InferOutput, object, optional, picklist } from "valibot";

export const filterLeadSchema = object({
  type: optional(
    array(
      picklist(["Buyer", "Seller", "Tenant", "Landlord"], "Invalid type selected"),
      "Please provide a valid list of types.",
    ),
  ),
  status: optional(
    array(
      picklist(["Pending", "Verified", "Rejected"], "Invalid status selected"),
      "Please provide a valid list of statuses.",
    ),
  ),
  result: optional(
    array(
      picklist(["Pending", "Won", "Lost", "Closed"], "Invalid result selected"),
      "Please provide a valid list of results.",
    ),
  ),
  paymentStatus: optional(picklist(["paid", "unpaid", "all"], "Invalid payment status selected")),
});

export type filterLeadType = InferOutput<typeof filterLeadSchema>;
