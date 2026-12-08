"use client";

import { useTRPC } from "@/trpc/react";
import { trpcClient } from "@/trpc/client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { toast } from "sonner";

const POLL_MS = 20_000;

/**
 * Picks up new panel events while the panel is open by polling every ~20 s (serverless functions
 * can't keep a live stream open). Shows a toast for other admins' uploads and refreshes the data.
 * Polling pauses while the tab is hidden; desktop notifications (Web Push) cover that case.
 * Mounted once in the protected layout.
 */
export function NotificationListener() {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();
  const me = useQuery({ ...trpc.auth.me.queryOptions(), staleTime: Infinity });

  // Last event id seen. The first poll only fetches it, so old events aren't replayed on page load.
  const cursor = useRef<number | undefined>(undefined);
  const { data: events } = useQuery({
    queryKey: ["PanelEvents"],
    queryFn: async () => {
      const res = await trpcClient.notifications.poll.query({ after: cursor.current });
      cursor.current = res.cursor;
      return res.events;
    },
    refetchInterval: POLL_MS,
    refetchIntervalInBackground: false,
    staleTime: 0,
  });

  useEffect(() => {
    if (!events?.length) return;
    queryClient.invalidateQueries({ queryKey: ["AllMedia"] });
    queryClient.invalidateQueries({ queryKey: ["MediaRecordings"] });
    for (const event of events) {
      if (event.actorId && event.actorId === me.data?.id) continue; // your own upload
      toast.info("New voice recording", {
        description: `${event.actorName ?? "An admin"} added a voice note for ${event.mediaName} (${event.mediaUuid}).`,
        action: { label: "View", onClick: () => router.push("/media") },
      });
    }
  }, [events, me.data?.id, queryClient, router]);

  return null;
}
