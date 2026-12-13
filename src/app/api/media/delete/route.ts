import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { getAppConfig } from "@/lib/env";

const schema = z.object({
  mediaIds: z.array(z.string().uuid()).min(1).max(100),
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
    return NextResponse.json({ error: "Invalid mediaIds" }, { status: 400 });
  }

  const { mediaIds } = parsed.data;
  const { trashRetentionDays } = getAppConfig();
  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + trashRetentionDays * 24 * 60 * 60 * 1000
  ).toISOString();

  const { data: owned } = await supabase
    .from("media")
    .select("id")
    .eq("user_id", user.id)
    .is("deleted_at", null)
    .in("id", mediaIds);

  const ownedIds = (owned ?? []).map((m) => m.id);
  if (ownedIds.length === 0) {
    return NextResponse.json(
      { error: "No active media items found" },
      { status: 404 }
    );
  }

  const { error: updateErr } = await supabase
    .from("media")
    .update({ deleted_at: now.toISOString() })
    .eq("user_id", user.id)
    .in("id", ownedIds);

  if (updateErr) {
    return NextResponse.json(
      { error: "Failed to move items to Recently Deleted" },
      { status: 500 }
    );
  }

  await supabase.from("deleted_media").upsert(
    ownedIds.map((media_id) => ({
      user_id: user.id,
      media_id,
      deleted_at: now.toISOString(),
      expires_at: expiresAt,
    })),
    { onConflict: "media_id" }
  );

  return NextResponse.json({
    deletedCount: ownedIds.length,
    expiresAt,
  });
}
