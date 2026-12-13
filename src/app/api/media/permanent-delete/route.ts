import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { isOwnedObjectKey } from "@/lib/r2/client";
import { deleteStorageObjects } from "@/lib/storage/provider";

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

  const { data: items } = await supabase
    .from("media")
    .select("id, storage_key, thumbnail_key")
    .eq("user_id", user.id)
    .in("id", mediaIds);

  if (!items || items.length === 0) {
    return NextResponse.json({ error: "No matching items found" }, { status: 404 });
  }

  const keysToDelete: string[] = [];
  for (const item of items) {
    if (isOwnedObjectKey(user.id, item.storage_key)) {
      keysToDelete.push(item.storage_key);
    }
    if (item.thumbnail_key && isOwnedObjectKey(user.id, item.thumbnail_key)) {
      keysToDelete.push(item.thumbnail_key);
    }
  }

  try {
    await deleteStorageObjects(keysToDelete);
  } catch (err) {
    // Queue failed R2 deletions for retryable background cleanup
    try {
      const admin = createAdminClient();
      await admin.from("cleanup_queue").insert(
        items.map((item) => ({
          user_id: user.id,
          storage_key: item.storage_key,
          thumbnail_key: item.thumbnail_key,
          last_error: err instanceof Error ? err.message : "R2 delete failed",
        }))
      );
    } catch {
      // Ignore if admin client unavailable
    }
  }

  const ownedIds = items.map((i) => i.id);

  // Clear album cover references if any
  await supabase
    .from("albums")
    .update({ cover_media_id: null })
    .eq("user_id", user.id)
    .in("cover_media_id", ownedIds);

  const { error: deleteErr } = await supabase
    .from("media")
    .delete()
    .eq("user_id", user.id)
    .in("id", ownedIds);

  if (deleteErr) {
    return NextResponse.json(
      { error: "Failed to remove database records" },
      { status: 500 }
    );
  }

  try {
    const admin = createAdminClient();
    await admin.rpc("reconcile_storage_usage", { p_user_id: user.id });
  } catch {
    // Non-fatal
  }

  return NextResponse.json({ permanentlyDeleted: ownedIds.length });
}
