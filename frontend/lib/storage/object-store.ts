import {
  DeleteObjectsCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";

import { CONTACT_ATTACHMENT_BUCKET, MAX_ATTACHMENT_BYTES } from "@/lib/contact/attachments";
import { FRONTEND_MEDIA_BUCKET, getPublicUrl } from "@/lib/storage/media";

export { CONTACT_ATTACHMENT_BUCKET, FRONTEND_MEDIA_BUCKET, getPublicUrl };

/**
 * Per-bucket upload ceiling — the replacement for Supabase Storage's
 * `file_size_limit`, which MinIO has no equivalent for: `s3:content-length-range`
 * is rejected as a bucket-policy condition key ("MalformedPolicy: invalid
 * condition key") and `mc quota set` is a *whole-bucket* hard quota enforced
 * asynchronously by the scanner, not a per-object limit.
 *
 * So the backstop lives here instead, at the one choke point every write to
 * object storage passes through. It does not replace the per-route checks
 * (those still reject early with a 413 and a user-facing message) — it catches
 * a future call site that forgets one.
 */
export const BUCKET_MAX_BYTES: Record<string, number> = {
  [FRONTEND_MEDIA_BUCKET]: 50 * 1024 * 1024,
  [CONTACT_ATTACHMENT_BUCKET]: MAX_ATTACHMENT_BYTES,
};

export class ObjectTooLargeError extends Error {
  constructor(bucket: string, size: number, limit: number) {
    super(`Object of ${size} bytes exceeds the ${limit} byte limit for bucket ${bucket}.`);
    this.name = "ObjectTooLargeError";
  }
}

let client: S3Client | null = null;

/** Shared S3 client for MinIO (path-style addressing is mandatory there). */
export function getObjectStoreClient() {
  if (client) return client;

  const endpoint = process.env.S3_ENDPOINT;
  const accessKeyId = process.env.S3_ACCESS_KEY_ID;
  const secretAccessKey = process.env.S3_SECRET_ACCESS_KEY;

  if (!endpoint || !accessKeyId || !secretAccessKey) {
    throw new Error(
      "Missing object storage configuration. Set S3_ENDPOINT, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY.",
    );
  }

  client = new S3Client({
    endpoint,
    region: process.env.S3_REGION ?? "us-east-1",
    credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true,
  });
  return client;
}

export class ObjectExistsError extends Error {
  constructor(path: string) {
    super(`The resource already exists: ${path}`);
    this.name = "ObjectExistsError";
  }
}

/**
 * Write an object. Refuses to overwrite (the Supabase Storage `upsert: false`
 * behaviour the call sites rely on) via the S3 conditional-write header, which
 * MinIO answers with 412 PreconditionFailed.
 */
export async function uploadObject(
  bucket: string,
  path: string,
  body: Blob | Buffer | Uint8Array | string,
  contentType?: string,
) {
  const limit = BUCKET_MAX_BYTES[bucket];
  if (limit !== undefined) {
    // Measured before a Blob is materialized, so an oversized upload is not
    // buffered into memory just to be rejected.
    const size =
      body instanceof Blob
        ? body.size
        : typeof body === "string"
          ? Buffer.byteLength(body)
          : body.byteLength;
    if (size > limit) throw new ObjectTooLargeError(bucket, size, limit);
  }

  const bytes =
    body instanceof Blob ? Buffer.from(await body.arrayBuffer()) : body;

  try {
    await getObjectStoreClient().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: path,
        Body: bytes,
        ContentType: contentType,
        IfNoneMatch: "*",
      }),
    );
  } catch (err) {
    const name = (err as { name?: string }).name ?? "";
    if (name === "PreconditionFailed" || name === "412") {
      throw new ObjectExistsError(path);
    }
    throw err;
  }

  return { bucket, path, publicUrl: getPublicUrl(path, bucket) };
}

export type ObjectEntry = {
  name: string;
  type: "folder" | "file";
  size: number | null;
  updatedAt: string | null;
};

/**
 * One directory level of `prefix`, folders and files merged and sorted by name
 * — the shape the media library expects.
 *
 * Offset paging is a client-side slice over the pages we had to walk
 * anyway (S3 has no offset). Fine for a directory-scoped listing; swap for
 * continuation-token cursors if a single folder ever holds tens of thousands
 * of objects.
 */
export async function listObjects(
  bucket: string,
  prefix: string,
  { limit, offset = 0 }: { limit: number; offset?: number },
): Promise<ObjectEntry[]> {
  const normalizedPrefix = prefix ? `${prefix.replace(/\/+$/, "")}/` : "";
  const need = offset + limit;
  const entries: ObjectEntry[] = [];
  let token: string | undefined;

  do {
    const page = await getObjectStoreClient().send(
      new ListObjectsV2Command({
        Bucket: bucket,
        Prefix: normalizedPrefix,
        Delimiter: "/",
        ContinuationToken: token,
      }),
    );

    for (const folder of page.CommonPrefixes ?? []) {
      const name = (folder.Prefix ?? "")
        .slice(normalizedPrefix.length)
        .replace(/\/$/, "");
      if (name) entries.push({ name, type: "folder", size: null, updatedAt: null });
    }

    for (const object of page.Contents ?? []) {
      const name = (object.Key ?? "").slice(normalizedPrefix.length);
      if (!name) continue;
      entries.push({
        name,
        type: "file",
        size: object.Size ?? null,
        updatedAt: object.LastModified?.toISOString() ?? null,
      });
    }

    token = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (token && entries.length < need);

  entries.sort((a, b) => a.name.localeCompare(b.name));
  return entries.slice(offset, need);
}

export async function removeObjects(bucket: string, paths: string[]) {
  const s3 = getObjectStoreClient();

  // DeleteObjects caps at 1000 keys per request.
  for (let i = 0; i < paths.length; i += 1000) {
    const result = await s3.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: paths.slice(i, i + 1000).map((Key) => ({ Key })) },
      }),
    );
    const failure = result.Errors?.[0];
    if (failure) {
      throw new Error(`Failed to delete ${failure.Key}: ${failure.Message ?? failure.Code}`);
    }
  }
}
