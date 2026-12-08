import { auth } from "@/server/auth";
import { usesBlob } from "@/server/lib/storage";
import { RECORDING_MAX_BYTES } from "@/server/services/recordings";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";

/**
 * Issues short-lived tokens so the browser can upload a voice note straight to the private Blob
 * store (Vercel functions only accept 4.5 MB request bodies). Only signed-in admins get a token, and
 * only for `media/<id>/recordings/...` paths. The file is registered afterwards with
 * `recordings.register`, which re-checks it on the server.
 */
export async function POST(request: Request) {
  if (!usesBlob()) return Response.json({ error: "Direct uploads are not enabled." }, { status: 404 });

  const body = (await request.json()) as HandleUploadBody;
  try {
    const json = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const session = await auth.api.getSession({ headers: request.headers });
        const role = session?.user.role;
        if (!session || (role !== "admin" && role !== "superadmin")) throw new Error("Not authorized");
        if (!/^media\/\d+\/recordings\/[^/]+$/.test(pathname)) throw new Error("Invalid upload path");
        return {
          // Voice notes are often labelled video/webm or video/mp4 by browsers.
          allowedContentTypes: ["audio/*", "video/webm", "video/mp4", "application/octet-stream"],
          maximumSizeInBytes: RECORDING_MAX_BYTES,
          addRandomSuffix: true,
          tokenPayload: JSON.stringify({ userId: session.user.id }),
        };
      },
      // Registration happens through recordings.register (this webhook can't reach localhost).
      onUploadCompleted: async () => {},
    });
    return Response.json(json);
  } catch (error) {
    return Response.json({ error: (error as Error).message }, { status: 400 });
  }
}
