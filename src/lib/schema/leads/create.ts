import {
  decimal,
  InferOutput,
  integer,
  minValue,
  nonEmpty,
  number,
  object,
  optional,
  picklist,
  pipe,
  regex,
  string,
  transform,
} from "valibot";

export const createLeadSchema = object({
  media_id: pipe(
    number("Please enter a valid media ID."),
    integer("Media ID must be an integer."),
    minValue(1, "Media ID must be a positive number.")
  ),
  type: picklist(["Buyer", "Seller", "Tenant", "Landlord"], "Please select a valid lead type."),
  name: pipe(string("Please enter lead name."), nonEmpty("Please enter lead name.")),
  phone: pipe(
    string("Please enter phone number."),
    regex(/^(?:\+?880|0)?1[1-9]\d{8}$/, "Must be a valid Bangladesh phone number."),
    transform((value) => {
      // Remove any leading 0
      let cleaned = value.replace(/^0/, "");

      // Add +880 if not already present
      if (!cleaned.startsWith("+880") && !cleaned.startsWith("880")) {
        cleaned = "+880" + cleaned;
      } else if (cleaned.startsWith("880")) {
        cleaned = "+" + cleaned;
      }

      return cleaned;
    })
  ),
  status: optional(picklist(["Pending", "Verified", "Rejected"], "Please select a valid status.")),
  result: optional(picklist(["Pending", "Won", "Lost", "Closed"], "Please select a valid result.")),
  amount: optional(pipe(string("Please enter an amount."), decimal("Amount must be a valid decimal number."))),
  address: pipe(string("Please enter your address."), nonEmpty("Please enter your address.")),
});

export type createLeadType = InferOutput<typeof createLeadSchema>;
