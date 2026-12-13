import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { createPresignedPartUrl } from "@/lib/r2/client";

const schema = z.object({
  sessionId: z.string().uuid(),
  partNumber: z.number().int().min(1).max(10000),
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
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  const { sessionId, partNumber } = parsed.data;

  const { data: session } = await supabase
    .from("upload_sessions")
    .select("id, media_id, multipart_upload_id, status, expires_at")
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!session || !session.multipart_upload_id) {
    return NextResponse.json(
      { error: "Upload session not found" },
      { status: 404 }
    );
  }

  if (
    session.status === "cancelled" ||
    session.status === "completed" ||
    new Date(session.expires_at).getTime() < Date.now()
  ) {
    return NextResponse.json(
      { error: "Upload session is no longer active" },
      { status: 409 }
    );
  }

  const { data: media } = await supabase
    .from("media")
    .select("storage_key")
    .eq("id", session.media_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!media) {
    return NextResponse.json({ error: "Media record missing" }, { status: 404 });
  }

  if (session.status === "preparing") {
    await supabase
      .from("upload_sessions")
      .update({ status: "uploading" })
      .eq("id", sessionId)
      .eq("user_id", user.id);

    await supabase
      .from("media")
      .update({ upload_status: "uploading" })
      .eq("id", session.media_id)
      .eq("user_id", user.id);
  }

  const url = await createPresignedPartUrl({
    key: media.storage_key,
    uploadId: session.multipart_upload_id,
    partNumber,
    expiresInSeconds: 900,
  });

  return NextResponse.json({ url, partNumber });
}
