"use client";

import type { AppRouter } from "@/server/routers/_app";
import { QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import { trpcClient } from "./client";
import { getQueryClient } from "./query-client";

export const { TRPCProvider, useTRPC, useTRPCClient } = createTRPCContext<AppRouter>();

/**
 * TanStack Query + tRPC for client components, in one provider:
 * `const trpc = useTRPC(); useQuery(trpc.media.list.queryOptions({...}))`.
 * Devtools render only in development (the package is a no-op in production builds).
 */
export function TRPCReactProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  );
}
