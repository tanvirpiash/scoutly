import { auth } from "@/server/auth";
import { readStored } from "@/server/lib/storage";

/**
 * Serves uploaded files and generated exports to signed-in panel users only (NID images are
 * sensitive). Works for both local-disk and private Vercel Blob storage.
 */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const session = await auth.api.getSession({ headers: req.headers });
  if (!session) return new Response("Unauthorized", { status: 401 });

  const key = (await params).path.map(decodeURIComponent).join("/");
  const file = await readStored(key);
  if (!file) return new Response("Not found", { status: 404 });

  const isDownload = key.startsWith("exports/");
  const name = key.split("/").pop()!.replace(/^\d+-[0-9a-f]{8}-/, "");
  const headers: Record<string, string> = {
    "Content-Type": file.contentType,
    "Cache-Control": "private, no-cache",
    "X-Content-Type-Options": "nosniff",
    "Content-Disposition": `${isDownload ? "attachment" : "inline"}; filename="${name}"`,
  };
  if (file.size !== undefined) headers["Content-Length"] = String(file.size);
  return new Response(file.stream, { headers });
}
