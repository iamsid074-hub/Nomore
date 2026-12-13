import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  const { data, error } = await supabase
    .from("upload_sessions")
    .select(
      "id, media_id, multipart_upload_id, completed_parts, status, expected_size, completed_bytes, expires_at, created_at, media:media_id(original_filename, mime_type, media_type, file_size)"
    )
    .eq("user_id", user.id)
    .in("status", ["preparing", "uploading", "failed"])
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    return NextResponse.json(
      { error: "Failed to load upload sessions" },
      { status: 500 }
    );
  }

  return NextResponse.json({ sessions: data ?? [] });
}
