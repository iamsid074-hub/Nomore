import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { getAppConfig } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import {
  MAX_FILE_SIZE_BYTES,
  MAX_THUMBNAIL_SIZE_BYTES,
  MULTIPART_CHUNK_SIZE_BYTES,
  MULTIPART_THRESHOLD_BYTES,
  getExtension,
  resolveMediaTypeSpec,
  sanitizeFilename,
} from "@/lib/media/validation";
import {
  buildUserObjectKey,
  initiateMultipartUpload,
} from "@/lib/r2/client";
import {
  createSignedUploadTarget,
  getStorageBackend,
} from "@/lib/storage/provider";

const initSchema = z.object({
  filename: z.string().min(1).max(255),
  mimeType: z.string().max(120).default(""),
  fileSize: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
  checksum: z
    .string()
    .regex(/^[a-f0-9]{64}$/i)
    .optional(),
  idempotencyKey: z.string().min(8).max(128),
  thumbnailSize: z
    .number()
    .int()
    .positive()
    .max(MAX_THUMBNAIL_SIZE_BYTES)
    .optional(),
  thumbnailMime: z.enum(["image/webp", "image/jpeg"]).optional(),
  width: z.number().int().positive().max(50000).optional(),
  height: z.number().int().positive().max(50000).optional(),
  duration: z.number().nonnegative().max(86400).optional(),
  allowDuplicate: z.boolean().optional().default(false),
});

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  const rate = checkRateLimit(`upload-init:${user.id}`, 300, 60_000);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many upload requests. Please slow down." },
      {
        status: 429,
        headers: { "Retry-After": String(rate.retryAfterSeconds) },
      }
    );
  }

  const storageBackend = getStorageBackend();
  if (!storageBackend) {
    return NextResponse.json(
      {
        error:
          "Cloud storage is not configured. Please configure Supabase or R2 environment variables.",
      },
      { status: 503 }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = initSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid upload request", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const spec = resolveMediaTypeSpec(input.mimeType, input.filename);
  if (!spec) {
    return NextResponse.json(
      {
        error:
          "Unsupported file type. Allowed: JPG, PNG, WebP, GIF, HEIC, HEIF, MP4, MOV, WebM, PDF.",
      },
      { status: 400 }
    );
  }

  // 1. Idempotency check
  const { data: existingIdem } = await supabase
    .from("media")
    .select("id, upload_status")
    .eq("user_id", user.id)
    .eq("idempotency_key", input.idempotencyKey)
    .maybeSingle();

  if (existingIdem?.upload_status === "completed") {
    return NextResponse.json({
      alreadyCompleted: true,
      mediaId: existingIdem.id,
    });
  }

  // 2. Duplicate checksum check
  if (input.checksum && !input.allowDuplicate) {
    const { data: dup } = await supabase
      .from("media")
      .select("id, original_filename")
      .eq("user_id", user.id)
      .eq("checksum", input.checksum.toLowerCase())
      .eq("upload_status", "completed")
      .is("deleted_at", null)
      .limit(1)
      .maybeSingle();

    if (dup) {
      return NextResponse.json(
        {
          error: `Duplicate file detected: "${dup.original_filename}" is already in your vault.`,
          duplicate: true,
          existingMediaId: dup.id,
          existingFilename: dup.original_filename,
        },
        { status: 409 }
      );
    }
  }

  // 3. Storage quota check (server-side)
  const { defaultQuotaBytes } = getAppConfig();
  const { data: usage } = await supabase
    .from("storage_usage")
    .select("used_bytes, quota_bytes")
    .eq("user_id", user.id)
    .maybeSingle();

  const usedBytes = usage?.used_bytes ?? 0;
  const quotaBytes = usage?.quota_bytes ?? defaultQuotaBytes;

  if (usedBytes + input.fileSize > quotaBytes) {
    return NextResponse.json(
      {
        error: "Storage quota exceeded. Free up space or delete unused items.",
        code: "QUOTA_EXCEEDED",
        usedBytes,
        quotaBytes,
      },
      { status: 413 }
    );
  }

  // Ensure storage_usage row exists if user was created before trigger
  if (!usage) {
    try {
      const admin = createAdminClient();
      await admin.from("storage_usage").upsert(
        { user_id: user.id, used_bytes: 0, quota_bytes: defaultQuotaBytes },
        { onConflict: "user_id" }
      );
    } catch {
      // Non-fatal if service role isn't configured in dev
    }
  }

  // 4. Create media + upload_session records
  const mediaId = crypto.randomUUID();
  const safeName = sanitizeFilename(input.filename);
  const ext = getExtension(safeName) || spec.extensions[0];
  const storageKey = buildUserObjectKey(user.id, mediaId, ext, "original");
  const thumbnailKey = input.thumbnailSize
    ? buildUserObjectKey(
        user.id,
        mediaId,
        input.thumbnailMime === "image/jpeg" ? "jpg" : "webp",
        "thumb"
      )
    : null;

  const { error: mediaErr } = await supabase.from("media").insert({
    id: mediaId,
    user_id: user.id,
    original_filename: safeName,
    storage_key: storageKey,
    thumbnail_key: thumbnailKey,
    mime_type: spec.mime,
    media_type: spec.mediaType,
    file_size: input.fileSize,
    checksum: input.checksum?.toLowerCase() ?? null,
    width: input.width ?? null,
    height: input.height ?? null,
    duration: input.duration ?? null,
    upload_status: "preparing",
    idempotency_key: input.idempotencyKey,
  });

  if (mediaErr) {
    return NextResponse.json(
      { error: "Failed to initialize upload record" },
      { status: 500 }
    );
  }

  if (storageBackend === "supabase" && input.fileSize > 50 * 1024 * 1024) {
    return NextResponse.json(
      {
        error:
          "Files larger than 50 MB require Cloudflare R2 multipart storage.",
      },
      { status: 413 }
    );
  }

  const isMultipart =
    storageBackend === "r2" && input.fileSize > MULTIPART_THRESHOLD_BYTES;
  let multipartUploadId: string | null = null;

  try {
    if (isMultipart) {
      multipartUploadId = await initiateMultipartUpload({
        key: storageKey,
        contentType: spec.mime,
      });
    }

    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const { data: session, error: sessionErr } = await supabase
      .from("upload_sessions")
      .insert({
        user_id: user.id,
        media_id: mediaId,
        multipart_upload_id: multipartUploadId,
        status: "preparing",
        expected_size: input.fileSize,
        completed_bytes: 0,
        expires_at: expiresAt,
      })
      .select("id")
      .single();

    if (sessionErr || !session) {
      throw new Error("Failed to create upload session");
    }

    const thumbnailUploadUrl =
      thumbnailKey && input.thumbnailSize
        ? await createSignedUploadTarget({
            key: thumbnailKey,
            contentType: input.thumbnailMime ?? "image/webp",
            contentLength: input.thumbnailSize,
            expiresInSeconds: 300,
          })
        : null;

    if (isMultipart) {
      const totalParts = Math.ceil(input.fileSize / MULTIPART_CHUNK_SIZE_BYTES);
      return NextResponse.json({
        mode: "multipart",
        mediaId,
        sessionId: session.id,
        uploadId: multipartUploadId,
        partSize: MULTIPART_CHUNK_SIZE_BYTES,
        totalParts,
        storageKey,
        thumbnailKey,
        thumbnailUploadUrl,
      });
    }

    const uploadUrl = await createSignedUploadTarget({
      key: storageKey,
      contentType: spec.mime,
      contentLength: input.fileSize,
      expiresInSeconds: 300,
    });

    return NextResponse.json({
      mode: "single",
      mediaId,
      sessionId: session.id,
      uploadUrl,
      storageKey,
      thumbnailKey,
      thumbnailUploadUrl,
    });
  } catch (err) {
    await supabase
      .from("media")
      .update({ upload_status: "failed" })
      .eq("id", mediaId)
      .eq("user_id", user.id);

    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to prepare cloud upload",
      },
      { status: 500 }
    );
  }
}
