import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { isOwnedObjectKey } from "@/lib/r2/client";
import { createSignedReadUrl } from "@/lib/storage/provider";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const download = searchParams.get("download") === "1";

  const { data: media, error } = await supabase
    .from("media")
    .select("id, user_id, storage_key, original_filename, upload_status")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !media) {
    return NextResponse.json({ error: "Media not found" }, { status: 404 });
  }

  if (media.upload_status !== "completed") {
    return NextResponse.json(
      { error: "Media upload is not completed" },
      { status: 409 }
    );
  }

  if (!isOwnedObjectKey(user.id, media.storage_key)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = await createSignedReadUrl({
    key: media.storage_key,
    expiresInSeconds: 300,
    downloadFilename: download ? media.original_filename : undefined,
  });

  return NextResponse.json({ url, expiresIn: 300 });
}
