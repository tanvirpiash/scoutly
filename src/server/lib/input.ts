import * as v from "valibot";

/** Minimal Standard Schema v1 shape (https://standardschema.dev), which tRPC accepts as an input parser. */
interface StandardSchema<Input, Output> {
  readonly "~standard": {
    readonly version: 1;
    readonly vendor: string;
    readonly validate: (
      value: unknown,
    ) =>
      | { readonly value: Output; readonly issues?: undefined }
      | { readonly issues: ReadonlyArray<{ readonly message: string; readonly path?: ReadonlyArray<PropertyKey> }> };
    readonly types?: { readonly input: Input; readonly output: Output };
  };
}

function formDataToObject(form: FormData) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of form.entries()) {
    if (value instanceof Blob && value.size === 0) continue;
    if (value === "") continue;
    out[key] = value;
  }
  return out;
}

/**
 * Wrap a valibot schema as a tRPC input parser that accepts either a plain object (server-side
 * caller / server actions) or a FormData body (HTTP clients uploading files). Empty strings and
 * empty file inputs become `undefined` so `optional()` fields work. Typed so clients may pass
 * `FormData` directly.
 */
export function formInput<TSchema extends v.GenericSchema>(
  schema: TSchema,
): StandardSchema<FormData | v.InferInput<TSchema>, v.InferOutput<TSchema>> {
  return {
    "~standard": {
      version: 1,
      vendor: "scoutly-form",
      validate: (raw) => {
        const result = v.safeParse(schema, raw instanceof FormData ? formDataToObject(raw) : raw);
        if (result.success) return { value: result.output };
        return {
          issues: result.issues.map((issue) => ({
            message: issue.message,
            path: issue.path?.map((p) => p.key as PropertyKey),
          })),
        };
      },
    },
  };
}

export const idInput = v.object({ id: v.pipe(v.number(), v.integer(), v.minValue(1)) });

export const idsInput = v.optional(v.array(v.pipe(v.number(), v.integer())));
