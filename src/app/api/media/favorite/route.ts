import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";

const schema = z.object({
  mediaIds: z.array(z.string().uuid()).min(1).max(100),
  favorite: z.boolean(),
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
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const { mediaIds, favorite } = parsed.data;

  // Verify ownership of all mediaIds
  const { data: owned } = await supabase
    .from("media")
    .select("id")
    .eq("user_id", user.id)
    .in("id", mediaIds);

  const ownedIds = (owned ?? []).map((r) => r.id);
  if (ownedIds.length === 0) {
    return NextResponse.json({ error: "No matching media found" }, { status: 404 });
  }

  if (favorite) {
    const rows = ownedIds.map((media_id) => ({
      user_id: user.id,
      media_id,
    }));
    const { error } = await supabase
      .from("favorites")
      .upsert(rows, { onConflict: "user_id,media_id" });
    if (error) {
      return NextResponse.json(
        { error: "Failed to favorite items" },
        { status: 500 }
      );
    }
  } else {
    const { error } = await supabase
      .from("favorites")
      .delete()
      .eq("user_id", user.id)
      .in("media_id", ownedIds);
    if (error) {
      return NextResponse.json(
        { error: "Failed to unfavorite items" },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ updated: ownedIds.length, favorite });
}
