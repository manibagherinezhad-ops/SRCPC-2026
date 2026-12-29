import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { join } from "node:path";
import { Readable } from "node:stream";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const formats = new Map([
  ["tracks", ["mp3", "audio/mpeg"]],
  ["covers", ["webp", "image/webp"]],
  ["lyrics", ["json", "application/json; charset=utf-8"]],
]);
const backend = process.env.API_INTERNAL_URL || "http://127.0.0.1:3001";
const privateHeaders = { "Cache-Control": "private, no-store", Vary: "Cookie" };

async function serveMedia(request, { params }) {
  const cookie = request.headers.get("cookie");
  if (!cookie) return new Response(null, { status: 403, headers: privateHeaders });

  let permission;
  try {
    permission = await fetch(backend + "/__admin/media-access", {
      method: "HEAD",
      headers: { cookie },
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(5000),
    });
  } catch {
    return new Response(null, { status: 503, headers: privateHeaders });
  }

  if (permission.status !== 204) {
    const status = permission.status === 403 ? 403 : 503;
    return new Response(null, { status, headers: privateHeaders });
  }

  const { kind, file } = await params;
  const format = formats.get(kind);
  if (!format || !/^[a-z0-9-]+\.[a-z0-9]+$/.test(file) || !file.endsWith("." + format[0])) {
    return new Response(null, { status: 404, headers: privateHeaders });
  }
  const path = join(process.cwd(), "private", "media", kind, file);
  const details = await stat(path).catch(error => {
    if (error.code !== "ENOENT") throw error;
    return null;
  });
  if (!details?.isFile()) return new Response(null, { status: 404, headers: privateHeaders });

  const headers = new Headers({
    ...privateHeaders,
    "Content-Type": format[1],
    "Accept-Ranges": "bytes",
  });
  const range = !request.headers.has("if-range") && request.headers.get("range")?.match(/^bytes=(\d*)-(\d*)$/i);
  let start = 0;
  let end = details.size - 1;
  let status = 200;
  if (range && (range[1] || range[2])) {
    if (range[1]) {
      start = Number(range[1]);
      if (range[2]) end = Math.min(end, Number(range[2]));
    } else {
      start = Math.max(0, details.size - Number(range[2]));
    }
    if (start > end) {
      headers.set("Content-Range", `bytes */${details.size}`);
      return new Response(null, { status: 416, headers });
    }
    status = 206;
    headers.set("Content-Range", `bytes ${start}-${end}/${details.size}`);
  }
  headers.set("Content-Length", String(end - start + 1));

  const body = request.method === "HEAD" ? null : Readable.toWeb(createReadStream(path, { start, end }));
  return new Response(body, { status, headers });
}

export { serveMedia as GET, serveMedia as HEAD };
