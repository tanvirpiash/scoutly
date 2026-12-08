import { InferOutput, object, pipe, regex, string, transform, custom } from "valibot";

// 🧹 Simple sanitizer: removes unsafe tags and inline event handlers
function sanitizeHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<iframe[^>]*>[\s\S]*?<\/iframe>/gi, "")
    .replace(/<object[^>]*>[\s\S]*?<\/object>/gi, "")
    .replace(/<embed[^>]*>[\s\S]*?<\/embed>/gi, "")
    .replace(/\son\w+="[^"]*"/gi, "") // remove inline onClick etc.
    .trim();
}

export const saveAppSettingsSchema = object({
  contact_number: pipe(
    string("Please enter a phone number."),
    regex(/^(?:\+?880|0)?1[1-9]\d{8}$/, "Must be a valid Bangladesh phone number."),
  ),

  whatsapp_number: pipe(
    string("Please enter a phone number."),
    regex(/^(?:\+?880|0)?1[1-9]\d{8}$/, "Must be a valid Bangladesh phone number."),
  ),

  conditions: pipe(
    string("Please enter terms and conditions."),
    // ✅ Type the callback argument explicitly so TS knows it's a string
    transform((val: string): string => sanitizeHtml(val)),
    custom((val) => {
      const plain = typeof val == "string" ? val.replace(/<[^>]*>/g, "").trim() : "";
      return plain.length > 0;
    }, "Conditions cannot be empty."),
  ),
});

export type saveAppSettingsType = InferOutput<typeof saveAppSettingsSchema>;
