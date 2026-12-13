import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { validateFileSignature } from "@/lib/media/validation";
import { completeMultipartUpload } from "@/lib/r2/client";
import {
  deleteStorageObject,
  getStorageObjectHeaderBytes,
  headStorageObject,
} from "@/lib/storage/provider";

const schema = z.object({
  sessionId: z.string().uuid(),
  parts: z
    .array(
      z.object({
        PartNumber: z.number().int().min(1),
        ETag: z.string().min(1),
      })
    )
    .optional(),
  checksum: z.string().regex(/^[a-f0-9]{64}$/i).optional(),
  width: z.number().int().positive().max(50000).optional(),
  height: z.number().int().positive().max(50000).optional(),
  duration: z.number().nonnegative().max(86400).optional(),
});

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid completion payload" }, { status: 400 });
  }

  const { sessionId, parts, checksum, width, height, duration } = parsed.data;

  const { data: session } = await supabase
    .from("upload_sessions")
    .select("*")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!session) {
    return NextResponse.json(
      { error: "Upload session not found" },
      { status: 404 }
    );
  }

  const { data: media } = await supabase
    .from("media")
    .select("*")
    .eq("id", session.media_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!media) {
    return NextResponse.json({ error: "Media record not found" }, { status: 404 });
  }

  if (media.upload_status === "completed") {
    return NextResponse.json({ verified: true, media });
  }

  await supabase
    .from("media")
    .update({ upload_status: "verifying" })
    .eq("id", media.id)
    .eq("user_id", user.id);

  await supabase
    .from("upload_sessions")
    .update({ status: "verifying" })
    .eq("id", session.id)
    .eq("user_id", user.id);

  try {
    // 1. Complete multipart upload if applicable
    if (session.multipart_upload_id) {
      const partList =
        parts && parts.length > 0
          ? parts
          : ((session.completed_parts as Array<{
              PartNumber: number;
              ETag: string;
            }>) ?? []);

      if (partList.length === 0) {
        throw new Error("No uploaded parts provided to complete multipart upload.");
      }

      await completeMultipartUpload({
        key: media.storage_key,
        uploadId: session.multipart_upload_id,
        parts: partList,
      });
    }

    // 2. Verify object exists in cloud storage and size matches (with brief retry for S3/B2 consistency)
    let head = await headStorageObject(media.storage_key);
    if (!head.exists) {
      for (const delayMs of [400, 900]) {
        await new Promise((r) => setTimeout(r, delayMs));
        head = await headStorageObject(media.storage_key);
        if (head.exists) break;
      }
    }
    if (!head.exists || (head.contentLength > 0 && head.contentLength !== media.file_size)) {
      throw new Error(
        `Uploaded object verification failed (expected ${media.file_size} bytes, got ${head.contentLength}).`
      );
    }

    // 3. Server-side magic-byte file signature check
    const headerBytes = await getStorageObjectHeaderBytes(media.storage_key, 32);
    if (!validateFileSignature(headerBytes, media.mime_type)) {
      // Remove invalid object immediately
      await deleteStorageObject(media.storage_key).catch(() => {});
      if (media.thumbnail_key) {
        await deleteStorageObject(media.thumbnail_key).catch(() => {});
      }
      throw new Error(
        "File content signature does not match the declared file type."
      );
    }

    // 4. Verify thumbnail existence if thumbnail_key was set
    let verifiedThumbKey = media.thumbnail_key;
    if (verifiedThumbKey) {
      const thumbHead = await headStorageObject(verifiedThumbKey);
      if (!thumbHead.exists) {
        verifiedThumbKey = null;
      }
    }

    // 5. Mark completed
    const { data: updatedMedia, error: updateErr } = await supabase
      .from("media")
      .update({
        upload_status: "completed",
        thumbnail_key: verifiedThumbKey,
        ...(checksum ? { checksum: checksum.toLowerCase() } : {}),
        ...(width !== undefined ? { width } : {}),
        ...(height !== undefined ? { height } : {}),
        ...(duration !== undefined ? { duration } : {}),
      })
      .eq("id", media.id)
      .eq("user_id", user.id)
      .select("*")
      .single();

    if (updateErr || !updatedMedia) {
      throw new Error("Failed to finalize media record in database.");
    }

    await supabase
      .from("upload_sessions")
      .update({
        status: "completed",
        completed_bytes: media.file_size,
      })
      .eq("id", session.id)
      .eq("user_id", user.id);

    // 6. Reconcile storage usage server-side
    try {
      const admin = createAdminClient();
      await admin.rpc("reconcile_storage_usage", { p_user_id: user.id });
    } catch {
      // Fallback if service role key not yet configured
    }

    return NextResponse.json({
      verified: true,
      media: updatedMedia,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Upload verification failed";

    await supabase
      .from("media")
      .update({ upload_status: "failed" })
      .eq("id", media.id)
      .eq("user_id", user.id);

    await supabase
      .from("upload_sessions")
      .update({ status: "failed" })
      .eq("id", session.id)
      .eq("user_id", user.id);

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
