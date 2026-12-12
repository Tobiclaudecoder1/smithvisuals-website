import { GetObjectCommand, S3ServiceException } from "@aws-sdk/client-s3";
import { FRONTEND_MEDIA_BUCKET, getObjectStoreClient } from "@/lib/storage/object-store";

/**
 * Medien aus dem Object Store unter der eigenen Origin: `/api/media/<bucket>/<pfad>`.
 *
 * Wozu: `NEXT_PUBLIC_S3_PUBLIC_ENDPOINT` wird beim Bauen einkompiliert. Eine
 * Installation, deren Domain erst beim Deployment feststeht (PR-Vorschau unter
 * `<nr>.domain`), kann deshalb keine eigene S3-Domain ins Bundle backen. Mit
 * `NEXT_PUBLIC_S3_PUBLIC_ENDPOINT=/api/media` zeigen alle Medien-URLs relativ
 * hierher, und der Server liest intern aus MinIO.
 *
 * Nur lesend, nur der öffentliche Medien-Bucket. Kontakt-Anhänge bleiben
 * draußen — sie hier auszuliefern hieße, Kundendateien unter der Website-
 * Domain zu veröffentlichen.
 */
const PUBLIC_MEDIA_BUCKETS = new Set([FRONTEND_MEDIA_BUCKET]);

export const dynamic = "force-dynamic";

const RANGE = /^bytes=\d*-\d*$/;

function statusOf(err: unknown): number {
  if (err instanceof S3ServiceException) return err.$metadata.httpStatusCode ?? 500;
  return 500;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ bucket: string; key: string[] }> },
) {
  const { bucket, key } = await params;
  if (!PUBLIC_MEDIA_BUCKETS.has(bucket) || !key?.length) {
    return new Response("Not found", { status: 404 });
  }
  // Next dekodiert %2F innerhalb eines Segments — erst zusammensetzen, dann prüfen.
  const objectKey = key.join("/");
  if (objectKey.split("/").some((part) => !part || part === "." || part === ".." || part.includes("\0"))) {
    return new Response("Bad request", { status: 400 });
  }

  const range = request.headers.get("range");
  const ifNoneMatch = request.headers.get("if-none-match");

  try {
    const obj = await getObjectStoreClient().send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: objectKey,
        ...(range && RANGE.test(range) ? { Range: range } : {}),
        ...(ifNoneMatch ? { IfNoneMatch: ifNoneMatch } : {}),
      }),
    );
    if (!obj.Body) return new Response("Not found", { status: 404 });

    const headers = new Headers({
      "Content-Type": obj.ContentType || "application/octet-stream",
      "Accept-Ranges": "bytes",
      "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
      "X-Content-Type-Options": "nosniff",
      // Hochgeladene SVGs laufen sonst unter der Website-Origin als Skript.
      "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
    });
    if (obj.ContentLength != null) headers.set("Content-Length", String(obj.ContentLength));
    if (obj.ContentRange) headers.set("Content-Range", obj.ContentRange);
    if (obj.ETag) headers.set("ETag", obj.ETag);
    if (obj.LastModified) headers.set("Last-Modified", obj.LastModified.toUTCString());

    return new Response(obj.Body.transformToWebStream(), {
      status: obj.ContentRange ? 206 : 200,
      headers,
    });
  } catch (err) {
    const status = statusOf(err);
    if (status === 304) return new Response(null, { status: 304 });
    if (status === 416) return new Response("Range not satisfiable", { status: 416 });
    if (status === 404 || status === 403) return new Response("Not found", { status: 404 });
    console.error("[api/media]", err);
    return new Response("Storage error", { status: 502 });
  }
}
