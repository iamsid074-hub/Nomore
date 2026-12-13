import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";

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

  const { error: updateErr } = await supabase
    .from("media")
    .update({ deleted_at: null })
    .eq("user_id", user.id)
    .in("id", mediaIds);

  if (updateErr) {
    return NextResponse.json(
      { error: "Failed to restore media" },
      { status: 500 }
    );
  }

  await supabase
    .from("deleted_media")
    .delete()
    .eq("user_id", user.id)
    .in("media_id", mediaIds);

  return NextResponse.json({ restored: mediaIds.length });
}
