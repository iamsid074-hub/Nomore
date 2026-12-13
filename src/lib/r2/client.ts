import {
  AbortMultipartUploadCommand,
  CompleteMultipartUploadCommand,
  CreateMultipartUploadCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
  UploadPartCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { getR2Env } from "@/lib/env";

let cachedClient: S3Client | null = null;

export function getR2Client(): { client: S3Client; bucket: string } {
  const r2 = getR2Env();
  if (!r2.isConfigured) {
    throw new Error(
      "Cloudflare R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, and R2_ENDPOINT."
    );
  }

  if (!cachedClient) {
    cachedClient = new S3Client({
      region: r2.region,
      endpoint: r2.endpoint,
      credentials: {
        accessKeyId: r2.accessKeyId,
        secretAccessKey: r2.secretAccessKey,
      },
      forcePathStyle: true,
    });
  }

  return { client: cachedClient, bucket: r2.bucketName };
}

export function buildUserObjectKey(
  userId: string,
  mediaId: string,
  extension: string,
  kind: "original" | "thumb"
): string {
  const safeExt = extension.replace(/[^a-z0-9]/gi, "").toLowerCase() || "bin";
  return `users/${userId}/${kind}/${mediaId}.${safeExt}`;
}

export function isOwnedObjectKey(userId: string, key: string): boolean {
  return key.startsWith(`users/${userId}/`) && !key.includes("..");
}

export async function createPresignedPutUrl(params: {
  key: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds?: number;
}): Promise<string> {
  const { client, bucket } = getR2Client();
  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: params.key,
    ContentType: params.contentType,
    ContentLength: params.contentLength,
  });
  return getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 300,
  });
}

export async function createPresignedGetUrl(params: {
  key: string;
  expiresInSeconds?: number;
  downloadFilename?: string;
}): Promise<string> {
  const { client, bucket } = getR2Client();
  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: params.key,
    ...(params.downloadFilename
      ? {
          ResponseContentDisposition: `attachment; filename="${params.downloadFilename.replace(/"/g, "")}"`,
        }
      : {}),
  });

  // Align signingDate to a 1-hour window for non-download view URLs so the
  // URL stays identical across tab switches and browsers can HTTP-cache thumbnails.
  const isViewOnly = !params.downloadFilename;
  const hourMs = 60 * 60 * 1000;
  const signingDate = isViewOnly
    ? new Date(Math.floor(Date.now() / hourMs) * hourMs)
    : new Date();

  return getSignedUrl(client, command, {
    expiresIn: isViewOnly ? 7200 : (params.expiresInSeconds ?? 300),
    signingDate,
  });
}

export async function initiateMultipartUpload(params: {
  key: string;
  contentType: string;
}): Promise<string> {
  const { client, bucket } = getR2Client();
  const result = await client.send(
    new CreateMultipartUploadCommand({
      Bucket: bucket,
      Key: params.key,
      ContentType: params.contentType,
    })
  );
  if (!result.UploadId) {
    throw new Error("R2 did not return a multipart UploadId.");
  }
  return result.UploadId;
}

export async function createPresignedPartUrl(params: {
  key: string;
  uploadId: string;
  partNumber: number;
  expiresInSeconds?: number;
}): Promise<string> {
  const { client, bucket } = getR2Client();
  const command = new UploadPartCommand({
    Bucket: bucket,
    Key: params.key,
    UploadId: params.uploadId,
    PartNumber: params.partNumber,
  });
  return getSignedUrl(client, command, {
    expiresIn: params.expiresInSeconds ?? 900,
  });
}

export async function completeMultipartUpload(params: {
  key: string;
  uploadId: string;
  parts: Array<{ PartNumber: number; ETag: string }>;
}): Promise<void> {
  const { client, bucket } = getR2Client();
  const sorted = [...params.parts].sort((a, b) => a.PartNumber - b.PartNumber);
  await client.send(
    new CompleteMultipartUploadCommand({
      Bucket: bucket,
      Key: params.key,
      UploadId: params.uploadId,
      MultipartUpload: {
        Parts: sorted,
      },
    })
  );
}

export async function abortMultipartUpload(params: {
  key: string;
  uploadId: string;
}): Promise<void> {
  const { client, bucket } = getR2Client();
  await client.send(
    new AbortMultipartUploadCommand({
      Bucket: bucket,
      Key: params.key,
      UploadId: params.uploadId,
    })
  );
}

export async function headR2Object(key: string): Promise<{
  exists: boolean;
  contentLength: number;
  etag?: string;
}> {
  const { client, bucket } = getR2Client();
  try {
    const res = await client.send(
      new HeadObjectCommand({
        Bucket: bucket,
        Key: key,
      })
    );
    return {
      exists: true,
      contentLength: res.ContentLength ?? 0,
      etag: res.ETag,
    };
  } catch {
    return { exists: false, contentLength: 0 };
  }
}

export async function getR2ObjectHeaderBytes(
  key: string,
  byteCount = 32
): Promise<Uint8Array> {
  const { client, bucket } = getR2Client();
  const res = await client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      Range: `bytes=0-${byteCount - 1}`,
    })
  );
  if (!res.Body) {
    return new Uint8Array(0);
  }
  return await res.Body.transformToByteArray();
}

export async function deleteR2Object(key: string): Promise<void> {
  const { client, bucket } = getR2Client();
  await client.send(
    new DeleteObjectCommand({
      Bucket: bucket,
      Key: key,
    })
  );
}

export async function deleteR2Objects(keys: string[]): Promise<void> {
  const uniqueKeys = Array.from(new Set(keys.filter(Boolean)));
  if (uniqueKeys.length === 0) return;
  const { client, bucket } = getR2Client();
  // S3 DeleteObjects supports up to 1000 keys per request
  for (let i = 0; i < uniqueKeys.length; i += 1000) {
    const batch = uniqueKeys.slice(i, i + 1000);
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: {
          Objects: batch.map((Key) => ({ Key })),
          Quiet: true,
        },
      })
    );
  }
}
