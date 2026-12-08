import { resetDemoData, demoConfig } from "@/server/demo";

export const maxDuration = 300;

/**
 * Nightly demo reset, called by Vercel Cron (see vercel.json). Vercel sends
 * `Authorization: Bearer <CRON_SECRET>`; without a configured secret the route stays closed.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  if (!demoConfig().enabled) return Response.json({ skipped: "demo mode is off" });
  const result = await resetDemoData();
  return Response.json({ ok: true, ...result });
}
