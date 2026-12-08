"use client";

import type { AppRouter } from "@/server/routers/_app";
import { createTRPCClient, httpBatchLink, httpLink, isNonJsonSerializable, splitLink } from "@trpc/client";
import superjson from "superjson";

/**
 * The browser's tRPC client. Use it inside TanStack Query functions and event handlers:
 * `useQuery({ queryKey: [...], queryFn: () => trpcClient.media.list.query({ page: 1 }) })`.
 * The same instance backs `useTRPC()` (see ./react.tsx).
 */
export const trpcClient = createTRPCClient<AppRouter>({
  links: [
    // FormData (file uploads) goes through a non-batched link without the JSON transformer.
    splitLink({
      condition: (op) => isNonJsonSerializable(op.input),
      true: httpLink({ url: "/api/trpc", transformer: { serialize: (d) => d, deserialize: superjson.deserialize } }),
      false: httpBatchLink({ url: "/api/trpc", transformer: superjson }),
    }),
  ],
});

/**
 * Form values → multipart FormData, for procedures that receive files. Files are appended as-is,
 * arrays as repeated keys, everything else as strings; null/undefined are skipped.
 */
export function toFormData(values: object): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(values)) {
    if (value === undefined || value === null) continue;
    if (value instanceof Blob) form.append(key, value);
    else if (Array.isArray(value)) value.forEach((v) => form.append(key, String(v)));
    else form.append(key, String(value));
  }
  return form;
}
