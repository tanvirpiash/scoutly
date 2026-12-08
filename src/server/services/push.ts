import { eq, inArray, ne } from "drizzle-orm";
// Namespace import: web-push is CommonJS and its default export is not interop-safe under Turbopack.
import * as webpush from "web-push";
import { db } from "../db";
import { pushSubscriptions } from "../db/schema";

/** Payload understood by public/sw.js. */
export interface PushPayload {
  title: string;
  body: string;
  url?: string;
  /** Notifications with the same tag replace each other instead of stacking. */
  tag?: string;
}

let configured: boolean | null = null;

/** Web Push is optional: without VAPID keys the panel still gets live in-app alerts. */
export function pushConfig() {
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT ?? "mailto:admin@scoutly.local";
  if (configured === null) {
    configured = false;
    if (publicKey && privateKey) {
      try {
        webpush.setVapidDetails(subject, publicKey, privateKey);
        configured = true;
      } catch (e) {
        console.error("[push] invalid VAPID configuration; desktop notifications disabled:", e);
      }
    }
  }
  return { enabled: configured, publicKey: configured ? publicKey! : null };
}

/**
 * Send a notification to every stored browser subscription (optionally skipping one user's
 * browsers, e.g. whoever triggered the event). Subscriptions the push service
 * reports as gone (404/410) are deleted. Never throws: push is best-effort.
 */
export async function sendPushToAll(payload: PushPayload, opts: { excludeUserId?: string | null } = {}) {
  if (!pushConfig().enabled) return { sent: 0, removed: 0 };

  const subs = await db
    .select()
    .from(pushSubscriptions)
    .where(opts.excludeUserId ? ne(pushSubscriptions.userId, opts.excludeUserId) : undefined);
  const gone: number[] = [];
  let sent = 0;

  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
          { TTL: 60 * 60 * 24, urgency: "normal" },
        );
        sent++;
      } catch (e) {
        if (e instanceof webpush.WebPushError && (e.statusCode === 404 || e.statusCode === 410)) gone.push(s.id);
        else console.error("[push] send failed:", e instanceof Error ? e.message : e);
      }
    }),
  );

  if (gone.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, gone));
  return { sent, removed: gone.length };
}

export async function removePushSubscription(endpoint: string) {
  await db.delete(pushSubscriptions).where(eq(pushSubscriptions.endpoint, endpoint));
}
