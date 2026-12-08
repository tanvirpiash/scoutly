import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import * as v from "valibot";
import { files, media, pushSubscriptions, user } from "../db/schema";
import { pushConfig, removePushSubscription, sendPushToAll } from "../services/push";
import { adminProcedure, createTRPCRouter } from "../trpc";

const pushSubscriptionInput = v.object({
  endpoint: v.pipe(v.string(), v.url(), v.startsWith("https://")),
  keys: v.object({
    p256dh: v.pipe(v.string(), v.nonEmpty()),
    auth: v.pipe(v.string(), v.nonEmpty()),
  }),
});

export type PanelEvent = {
  type: "recording.created";
  recordingId: number;
  mediaId: number;
  mediaName: string;
  mediaUuid: string;
  actorId: string | null;
  actorName: string | null;
  at: Date;
};

export const notificationsRouter = createTRPCRouter({
  /**
   * New panel events since `after` (a recording id cursor). The open panel polls this every ~20 s;
   * serverless functions can't hold long-lived streams. Without `after`, only the current cursor is
   * returned so a freshly opened panel doesn't replay old events.
   */
  poll: adminProcedure
    .input(v.object({ after: v.optional(v.pipe(v.number(), v.integer(), v.minValue(0))) }))
    .query(async ({ ctx, input }) => {
      const isRecording = and(eq(files.purpose, "recording"), eq(files.fileableType, "media"), isNull(files.deletedAt));
      if (input.after === undefined) {
        const [row] = await ctx.db
          .select({ max: sql<number>`coalesce(max(${files.id}), 0)::int` })
          .from(files)
          .where(isRecording);
        return { cursor: row?.max ?? 0, events: [] as PanelEvent[] };
      }

      const rows = await ctx.db
        .select({
          id: files.id,
          createdAt: files.createdAt,
          createdBy: files.createdBy,
          mediaId: media.id,
          mediaName: media.name,
          mediaUuid: media.uuid,
          actorName: user.name,
        })
        .from(files)
        .innerJoin(media, eq(media.id, files.fileableId))
        .leftJoin(user, eq(user.id, files.createdBy))
        .where(and(isRecording, gt(files.id, input.after)))
        .orderBy(desc(files.id))
        .limit(20);

      const events: PanelEvent[] = rows.reverse().map((r) => ({
        type: "recording.created",
        recordingId: r.id,
        mediaId: r.mediaId,
        mediaName: r.mediaName,
        mediaUuid: r.mediaUuid,
        actorId: r.createdBy,
        actorName: r.actorName,
        at: r.createdAt,
      }));
      return { cursor: rows.length ? Math.max(input.after, ...rows.map((r) => r.id)) : input.after, events };
    }),

  /** Whether Web Push is configured, and the VAPID public key browsers subscribe with. */
  pushConfig: adminProcedure.query(() => pushConfig()),

  /** Save (or move to the current user) this browser's push subscription. */
  pushSubscribe: adminProcedure.input(pushSubscriptionInput).mutation(async ({ ctx, input }) => {
    await ctx.db
      .insert(pushSubscriptions)
      .values({
        userId: ctx.user.id,
        endpoint: input.endpoint,
        p256dh: input.keys.p256dh,
        auth: input.keys.auth,
        userAgent: ctx.headers.get("user-agent"),
      })
      .onConflictDoUpdate({
        target: pushSubscriptions.endpoint,
        set: {
          userId: ctx.user.id,
          p256dh: sql`excluded.p256dh`,
          auth: sql`excluded.auth`,
          userAgent: sql`excluded.user_agent`,
          updatedAt: new Date(),
        },
      });
    return { status: true, message: "Desktop notifications enabled" };
  }),

  pushUnsubscribe: adminProcedure
    .input(v.object({ endpoint: v.string() }))
    .mutation(async ({ input }) => {
      await removePushSubscription(input.endpoint);
      return { status: true, message: "Desktop notifications disabled" };
    }),

  /** Send a test notification to every subscribed browser. */
  pushTest: adminProcedure.mutation(async ({ ctx }) => {
    const result = await sendPushToAll({
      title: "Scoutly test notification",
      body: `Sent by ${ctx.user.name}. Desktop notifications are working.`,
      url: "/",
      tag: "scoutly-test",
    });
    return { status: true, message: `Sent to ${result.sent} browser(s)`, ...result };
  }),
});
