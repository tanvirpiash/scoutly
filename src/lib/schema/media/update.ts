import {
  blob,
  InferOutput,
  literal,
  maxLength,
  mimeType,
  minLength,
  nonEmpty,
  object,
  optional,
  pipe,
  regex,
  string,
  transform,
  union,
} from "valibot";

export const updateMediaSchema = object({
  uuid: pipe(string("Please enter media ID."), nonEmpty("Media ID can't be empty.")),
  name: pipe(string("Please enter media name."), nonEmpty("Please enter media name.")),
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
    }),
  ),
  designation: union(
    [literal("Security"), literal("Manager"), literal("Caretaker"), literal("Floating")],
    "Please select a valid designation.",
  ),
  mobile_banking: union(
    [literal("bKash"), literal("Nagad"), literal("Rocket"), literal("Upay")],
    "Please select a valid mobile banking provider.",
  ),
  mobile_banking_number: pipe(
    string("Please enter mobile banking number."),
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
    }),
  ),
  photo: optional(
    pipe(blob("Please select a photo."), mimeType(["image/jpeg", "image/png"], "Please select a JPEG or PNG file.")),
  ),
  nid_number: optional(
    pipe(
      string("Please enter NID number."),
      regex(/^\d{10}(\d{3})?(\d{4})?$/, "Must be a valid Bangladesh NID (10, 13, or 17 digits)."),
      minLength(10, "NID must be at least 10 digits."),
      maxLength(17, "NID must not exceed 17 digits."),
    ),
  ),
  nid_front: optional(
    pipe(
      blob("Please select NID front image."),
      mimeType(["image/jpeg", "image/png"], "Please select a JPEG or PNG file."),
    ),
  ),
  nid_back: optional(
    pipe(
      blob("Please select NID back image."),
      mimeType(["image/jpeg", "image/png"], "Please select a JPEG or PNG file."),
    ),
  ),
  address: pipe(string("Please enter your address."), nonEmpty("Please enter your address.")),
});

export type updateMediaType = InferOutput<typeof updateMediaSchema>;
