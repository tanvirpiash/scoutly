import { TRPCError } from "@trpc/server";
import { and, count, desc, eq, isNull } from "drizzle-orm";
import * as v from "valibot";
import { files } from "../db/schema";
import { formInput, idInput } from "../lib/input";
import { offsetOf, paginate } from "../lib/pagination";
import { createRecording, RECORDING_MAX_BYTES } from "../services/recordings";
import { usesBlob } from "../lib/storage";
import { serializeFile } from "../services/serializers";
import { adminProcedure, createTRPCRouter } from "../trpc";

const AUDIO_EXTENSIONS = /\.(mp3|m4a|aac|wav|ogg|oga|opus|webm|weba|amr|3gp|flac)$/i;

/** WebM/MP4 voice notes are often labelled video/* by browsers and OSes, so also trust the extension. */
const isAudioFile = (f: File) => f.type.startsWith("audio/") || AUDIO_EXTENSIONS.test(f.name);

const recordingsOf = (mediaId: number) =>
  and(
    eq(files.fileableType, "media"),
    eq(files.fileableId, mediaId),
    eq(files.purpose, "recording"),
    isNull(files.deletedAt),
  );

/**
 * Voice notes recorded by media. Uploading happens from the media mobile app (not part of this
 * backend yet); the admin panel lists them and marks them as played.
 */
export const recordingsRouter = createTRPCRouter({
  list: adminProcedure
    .input(
      v.object({
        media_id: v.pipe(v.number(), v.integer()),
        page: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1)), 1),
        per_page: v.optional(v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(100)), 10),
      }),
    )
    .query(async ({ ctx, input }) => {
      const where = recordingsOf(input.media_id);
      const [[{ total }], rows] = await Promise.all([
        ctx.db.select({ total: count() }).from(files).where(where),
        ctx.db
          .select()
          .from(files)
          .where(where)
          .orderBy(desc(files.createdAt))
          .limit(input.per_page)
          .offset(offsetOf(input.page, input.per_page)),
      ]);
      return paginate({
        data: rows.map(serializeFile),
        total,
        page: input.page,
        perPage: input.per_page,
        path: "/recordings",
      });
    }),

  /**
   * Attach a voice note to a media (multipart: media_id, file, duration?). Alerts the other admins.
   */
  upload: adminProcedure
    .input(
      formInput(
        v.object({
          media_id: v.pipe(v.unknown(), v.transform(Number), v.number(), v.integer(), v.minValue(1)),
          file: v.pipe(
            v.file("Please attach the recording file."),
            v.check(isAudioFile, "Only audio files can be uploaded as recordings."),
            v.maxSize(RECORDING_MAX_BYTES, "Recordings must be smaller than 25 MB."),
          ),
          duration: v.optional(v.pipe(v.unknown(), v.transform(Number), v.number(), v.minValue(0))),
        }),
      ),
    )
    .mutation(async ({ ctx, input }) => {
      const data = await createRecording({
        mediaId: input.media_id,
        source: { file: input.file },
        durationSeconds: input.duration,
        uploadedBy: { id: ctx.user.id, name: ctx.user.name },
      });
      return { status: true, message: "Recording uploaded", data };
    }),

  /** How the browser should upload: straight to Blob storage (production) or through the server (local). */
  uploadMode: adminProcedure.query(() => ({ direct: usesBlob(), maxBytes: RECORDING_MAX_BYTES })),

  /** Register a voice note the browser already uploaded directly to Blob storage. */
  register: adminProcedure
    .input(
      v.object({
        media_id: v.pipe(v.number(), v.integer(), v.minValue(1)),
        key: v.pipe(v.string(), v.maxLength(300)),
        original_name: v.pipe(v.string(), v.nonEmpty(), v.maxLength(200)),
        duration: v.optional(v.pipe(v.number(), v.minValue(0))),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      if (!isAudioFile({ name: input.original_name, type: "" } as File)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Only audio files can be uploaded as recordings." });
      }
      const data = await createRecording({
        mediaId: input.media_id,
        source: { key: input.key, originalName: input.original_name },
        durationSeconds: input.duration,
        uploadedBy: { id: ctx.user.id, name: ctx.user.name },
      });
      return { status: true, message: "Recording uploaded", data };
    }),

  markViewed: adminProcedure.input(idInput).mutation(async ({ ctx, input }) => {
    const [row] = await ctx.db
      .update(files)
      .set({ isViewed: true, updatedBy: ctx.user.id })
      .where(and(eq(files.id, input.id), eq(files.purpose, "recording"), isNull(files.deletedAt)))
      .returning();
    if (!row) throw new TRPCError({ code: "NOT_FOUND", message: "Recording not found." });
    return { status: true, message: "Recording marked as viewed", data: serializeFile(row) };
  }),
});
