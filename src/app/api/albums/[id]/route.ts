import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";

const updateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  coverMediaId: z.string().uuid().nullable().optional(),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  const { id } = await context.params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid album update" }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updates.name = parsed.data.name;
  if (parsed.data.description !== undefined)
    updates.description = parsed.data.description;
  if (parsed.data.coverMediaId !== undefined) {
    if (parsed.data.coverMediaId) {
      const { data: media } = await supabase
        .from("media")
        .select("id")
        .eq("id", parsed.data.coverMediaId)
        .eq("user_id", user.id)
        .maybeSingle();
      if (!media) {
        return NextResponse.json(
          { error: "Cover media not found" },
          { status: 404 }
        );
      }
    }
    updates.cover_media_id = parsed.data.coverMediaId;
  }

  const { data: album, error } = await supabase
    .from("albums")
    .update(updates)
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .maybeSingle();

  if (error || !album) {
    return NextResponse.json({ error: "Album not found" }, { status: 404 });
  }

  return NextResponse.json({ album });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  const { id } = await context.params;

  // Deleting an album removes album & album_media links ONLY — never deletes media items!
  const { error } = await supabase
    .from("albums")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return NextResponse.json(
      { error: "Failed to delete album" },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
