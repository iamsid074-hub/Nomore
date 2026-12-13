import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { abortMultipartUpload } from "@/lib/r2/client";
import { deleteStorageObject } from "@/lib/storage/provider";

const schema = z.object({
  sessionId: z.string().uuid(),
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
    return NextResponse.json({ error: "Invalid sessionId" }, { status: 400 });
  }

  const { sessionId } = parsed.data;

  const { data: session } = await supabase
    .from("upload_sessions")
    .select("id, media_id, multipart_upload_id, status")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!session) {
    return NextResponse.json({ error: "Session not found" }, { status: 404 });
  }

  if (session.status === "completed") {
    return NextResponse.json(
      { error: "Cannot abort a completed upload" },
      { status: 409 }
    );
  }

  const { data: media } = await supabase
    .from("media")
    .select("id, storage_key, thumbnail_key")
    .eq("id", session.media_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (media) {
    if (session.multipart_upload_id) {
      await abortMultipartUpload({
        key: media.storage_key,
        uploadId: session.multipart_upload_id,
      }).catch(() => {});
    } else {
      await deleteStorageObject(media.storage_key).catch(() => {});
    }
    if (media.thumbnail_key) {
      await deleteStorageObject(media.thumbnail_key).catch(() => {});
    }

    await supabase
      .from("media")
      .update({ upload_status: "cancelled" })
      .eq("id", media.id)
      .eq("user_id", user.id);
  }

  await supabase
    .from("upload_sessions")
    .update({ status: "cancelled" })
    .eq("id", sessionId)
    .eq("user_id", user.id);

  return NextResponse.json({ cancelled: true });
}
