/**
 * Create the MinIO buckets and make them anonymously readable, so the public
 * object URLs the app hands out resolve without signing. Idempotent.
 */
import { CreateBucketCommand, PutBucketPolicyCommand, type S3Client } from "@aws-sdk/client-s3";

import { loadProjectEnv } from "./load-env";

const publicReadPolicy = (bucket: string) =>
  JSON.stringify({
    Version: "2012-10-17",
    Statement: [
      {
        Effect: "Allow",
        Principal: { AWS: ["*"] },
        Action: ["s3:GetObject"],
        Resource: [`arn:aws:s3:::${bucket}/*`],
      },
    ],
  });

async function ensureBucket(s3: S3Client, bucket: string) {
  try {
    await s3.send(new CreateBucketCommand({ Bucket: bucket }));
    console.log(`  created bucket ${bucket}`);
  } catch (err) {
    const name = (err as { name?: string }).name;
    if (name !== "BucketAlreadyOwnedByYou" && name !== "BucketAlreadyExists") throw err;
    console.log(`  bucket ${bucket} already exists`);
  }

  await s3.send(
    new PutBucketPolicyCommand({ Bucket: bucket, Policy: publicReadPolicy(bucket) }),
  );
  console.log(`  bucket ${bucket} is publicly readable`);
}

async function main() {
  loadProjectEnv();
  // Imported after the env file is loaded — bucket names come from env.
  const { getObjectStoreClient, FRONTEND_MEDIA_BUCKET, CONTACT_ATTACHMENT_BUCKET } =
    await import("@/lib/storage/object-store");

  console.log(`Object storage setup (${process.env.S3_ENDPOINT})`);
  const s3 = getObjectStoreClient();
  await ensureBucket(s3, FRONTEND_MEDIA_BUCKET);
  await ensureBucket(s3, CONTACT_ATTACHMENT_BUCKET);
  console.log("Done.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
