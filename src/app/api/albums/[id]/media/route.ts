import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";

const schema = z.object({
  mediaIds: z.array(z.string().uuid()).min(1).max(200),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;
  const { id: albumId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid mediaIds" }, { status: 400 });
  }

  const { data: album } = await supabase
    .from("albums")
    .select("id")
    .eq("id", albumId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!album) {
    return NextResponse.json({ error: "Album not found" }, { status: 404 });
  }

  const { data: ownedMedia } = await supabase
    .from("media")
    .select("id")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .in("id", parsed.data.mediaIds);

  const validIds = (ownedMedia ?? []).map((m) => m.id);
  if (validIds.length === 0) {
    return NextResponse.json({ error: "No valid media items" }, { status: 400 });
  }

  const { error } = await supabase.from("album_media").upsert(
    validIds.map((media_id) => ({
      album_id: albumId,
      media_id,
      user_id: user.id,
    })),
    { onConflict: "album_id,media_id" }
  );

  if (error) {
    return NextResponse.json(
      { error: "Failed to add media to album" },
      { status: 500 }
    );
  }

  return NextResponse.json({ added: validIds.length });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;
  const { id: albumId } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid mediaIds" }, { status: 400 });
  }

  const { error } = await supabase
    .from("album_media")
    .delete()
    .eq("album_id", albumId)
    .eq("user_id", user.id)
    .in("media_id", parsed.data.mediaIds);

  if (error) {
    return NextResponse.json(
      { error: "Failed to remove media from album" },
      { status: 500 }
    );
  }

  return NextResponse.json({ removed: parsed.data.mediaIds.length });
}
