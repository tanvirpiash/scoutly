import { TRPCError } from "@trpc/server";
import { and, eq, isNull } from "drizzle-orm";
import path from "node:path";
import { db } from "../db";
import { files, media } from "../db/schema";
import { saveUpload, statStored } from "../lib/storage";
import { sendPushToAll } from "./push";
import { serializeFile } from "./serializers";

export const RECORDING_MAX_BYTES = 25 * 1024 * 1024;
export const recordingKeyPrefix = (mediaId: number) => `media/${mediaId}/recordings/`;

/** Run after the response is sent (Vercel keeps the function alive for it); plain fire-and-forget elsewhere. */
async function afterResponse(task: () => Promise<unknown>) {
  try {
    const { after } = await import("next/server");
    after(task);
  } catch {
    void task().catch(() => undefined);
  }
}

type RecordingSource =
  /** File bytes received by the server (local development, small uploads). */
  | { file: Blob }
  /** File the browser already uploaded straight to storage (Vercel Blob client upload). */
  | { key: string; originalName: string };

/**
 * Store a voice note for a media and alert the other admins (Web Push now; open panels pick it up
 * on their next poll via `notifications.poll`). Admins upload recordings from the panel.
 */
export async function createRecording(opts: {
  mediaId: number;
  source: RecordingSource;
  durationSeconds?: number;
  uploadedBy: { id: string; name: string };
}) {
  const owner = await db.query.media.findFirst({
    where: and(eq(media.id, opts.mediaId), isNull(media.deletedAt)),
  });
  if (!owner) throw new TRPCError({ code: "NOT_FOUND", message: "Media not found." });

  let stored: { path: string; originalName: string; mimeType: string; size: number; extension: string };
  if ("file" in opts.source) {
    stored = await saveUpload(recordingKeyPrefix(owner.id).slice(0, -1), opts.source.file);
  } else {
    const { key, originalName } = opts.source;
    if (!key.startsWith(recordingKeyPrefix(owner.id))) {
      throw new TRPCError({ code: "BAD_REQUEST", message: "Upload does not belong to this media." });
    }
    const info = await statStored(key);
    if (!info) throw new TRPCError({ code: "BAD_REQUEST", message: "Uploaded file was not found." });
    if (info.size > RECORDING_MAX_BYTES) throw new TRPCError({ code: "BAD_REQUEST", message: "Recording is too large." });
    stored = {
      path: key,
      originalName,
      mimeType: info.contentType,
      size: info.size,
      extension: path.extname(originalName).replace(/^\./, "").toLowerCase(),
    };
  }

  const [row] = await db
    .insert(files)
    .values({
      ...stored,
      purpose: "recording",
      fileableType: "media",
      fileableId: owner.id,
      isViewed: false,
      extraData: opts.durationSeconds !== undefined ? { duration: String(opts.durationSeconds) } : {},
      createdBy: opts.uploadedBy.id,
    })
    .returning();

  await afterResponse(() =>
    sendPushToAll(
      {
        title: "New voice recording",
        body: `${opts.uploadedBy.name} added a voice note for ${owner.name} (${owner.uuid}).`,
        url: "/media",
        tag: `recording-${owner.id}`,
      },
      { excludeUserId: opts.uploadedBy.id },
    ),
  );

  return serializeFile(row);
}
