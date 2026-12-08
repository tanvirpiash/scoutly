"use client";

import { Button } from "@/components/ui/button";
import { useTRPC } from "@/trpc/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader, Upload } from "lucide-react";
import { useRef } from "react";
import { toast } from "sonner";

const ACCEPT = "audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.webm,.weba,.amr,.3gp,.flac";
const MAX_BYTES = 25 * 1024 * 1024;

/** Duration in seconds read from the file's metadata, or undefined if the browser can't decode it. */
function readDuration(file: File): Promise<number | undefined> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const audio = new Audio();
    const done = (value?: number) => {
      URL.revokeObjectURL(url);
      resolve(value);
    };
    const timer = setTimeout(() => done(undefined), 3000);
    audio.preload = "metadata";
    audio.onloadedmetadata = () => {
      clearTimeout(timer);
      done(Number.isFinite(audio.duration) ? Math.round(audio.duration) : undefined);
    };
    audio.onerror = () => {
      clearTimeout(timer);
      done(undefined);
    };
    audio.src = url;
  });
}

/** "Upload voice note" button for a media's Voice Notes dialog. */
export function RecordingUpload({ mediaId }: { mediaId: number }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);

  const mode = useQuery({ ...trpc.recordings.uploadMode.queryOptions(), staleTime: Infinity });
  const viaServer = useMutation(trpc.recordings.upload.mutationOptions());
  const register = useMutation(trpc.recordings.register.mutationOptions());

  /**
   * Production (Vercel): the browser uploads straight to the private Blob store, then registers the
   * file. Local development: the file goes through the server as multipart form data.
   */
  const upload = useMutation({
    mutationFn: async ({ file, duration }: { file: File; duration?: number }) => {
      if (mode.data?.direct) {
        const { upload: uploadToBlob } = await import("@vercel/blob/client");
        const safe = file.name.replace(/[^a-zA-Z0-9._-]+/g, "_").slice(-80) || "voice-note";
        const blob = await uploadToBlob(`media/${mediaId}/recordings/${safe}`, file, {
          access: "private",
          handleUploadUrl: "/api/uploads/recording",
          multipart: file.size > 8 * 1024 * 1024,
          contentType: file.type || undefined,
        });
        return register.mutateAsync({ media_id: mediaId, key: blob.pathname, original_name: file.name, duration });
      }
      const form = new FormData();
      form.append("media_id", String(mediaId));
      form.append("file", file);
      if (duration !== undefined) form.append("duration", String(duration));
      return viaServer.mutateAsync(form);
    },
    onSuccess: () => {
      toast.success("Voice note uploaded");
      queryClient.invalidateQueries({ queryKey: ["MediaRecordings", mediaId] });
      queryClient.invalidateQueries({ queryKey: ["AllMedia"] });
    },
    onError: (error) => toast.error(error.message || "Could not upload the voice note"),
  });

  const onFile = async (file: File | undefined) => {
    if (inputRef.current) inputRef.current.value = ""; // allow picking the same file again
    if (!file) return;
    if (file.size > MAX_BYTES) {
      toast.error("Recordings must be smaller than 25 MB.");
      return;
    }
    const duration = await readDuration(file);
    upload.mutate({ file, duration });
  };

  return (
    <>
      <input
        ref={inputRef}
        type='file'
        accept={ACCEPT}
        className='hidden'
        aria-hidden
        tabIndex={-1}
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <Button
        type='button'
        size='sm'
        variant='outline'
        disabled={upload.isPending}
        onClick={() => inputRef.current?.click()}
      >
        {upload.isPending ? <Loader className='animate-spin' /> : <Upload />}
        {upload.isPending ? "Uploading..." : "Upload voice note"}
      </Button>
    </>
  );
}
