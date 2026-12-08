"use client";
import { NotificationListener } from "@/components/notifications/notification-listener";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

/**
 * Other tabs ask this tab to refresh data via BroadcastChannel (see src/lib/invalidate-query.ts).
 * Uses the QueryClient from context (TRPCReactProvider in the root layout).
 */
function CrossTabInvalidation() {
  const queryClient = useQueryClient();

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("query-invalidation");
    channel.onmessage = (event: MessageEvent<{ type: string; queryKey: string[] }>) => {
      if (event.data.type === "INVALIDATE_QUERY") {
        queryClient.invalidateQueries({ queryKey: event.data.queryKey });
      }
    };
    return () => channel.close();
  }, [queryClient]);

  return null;
}

/** Client-side extras for the signed-in part of the app (the query/tRPC provider is in the root layout). */
export default function AppProviders({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <CrossTabInvalidation />
      <NotificationListener />
      {children}
    </>
  );
}
