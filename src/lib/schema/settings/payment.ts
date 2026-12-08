import { check, decimal, InferOutput, minValue, number, object, picklist, pipe, string } from "valibot";

export const savePaymentSettingsSchema = object({
  bonus_payment_cycle: picklist(["month", "year"], "Please select a valid payment cycle."),
  bonus_payment_tenure: pipe(number("Please enter a number."), minValue(1, "Tenure must be a valid number.")),
  lead_referral_payment: pipe(
    string("Please enter an amount."),
    decimal("Amount must be a valid decimal number."),
    check((value) => parseFloat(value) > 0, "Amount must be greater than 0.00"),
  ),
  lead_payment_tenure: picklist(["Monthly", "Weekly", "Quarterly"], "Please select a valid payment cycle."),
});

export type savePaymentSettingsType = InferOutput<typeof savePaymentSettingsSchema>;
