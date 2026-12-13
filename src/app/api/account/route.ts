import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/server";
import { isOwnedObjectKey } from "@/lib/r2/client";
import { deleteStorageObjects, isStorageConfigured } from "@/lib/storage/provider";

const patchSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
});

export async function PATCH(request: Request) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Display name must be between 1 and 80 characters" },
      { status: 400 }
    );
  }

  const { error } = await supabase
    .from("profiles")
    .upsert(
      { id: user.id, display_name: parsed.data.displayName },
      { onConflict: "id" }
    );

  if (error) {
    return NextResponse.json(
      { error: "Failed to update profile" },
      { status: 500 }
    );
  }

  return NextResponse.json({ displayName: parsed.data.displayName });
}

export async function DELETE(request: Request) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  let body: { confirmation?: string } = {};
  try {
    body = (await request.json()) as { confirmation?: string };
  } catch {
    // ignore
  }

  if (body.confirmation !== "DELETE MY ACCOUNT") {
    return NextResponse.json(
      { error: 'Please confirm by typing "DELETE MY ACCOUNT".' },
      { status: 400 }
    );
  }

  // 1. Collect all user R2 object keys
  const { data: mediaRows } = await supabase
    .from("media")
    .select("storage_key, thumbnail_key")
    .eq("user_id", user.id);

  const keys: string[] = [];
  for (const row of mediaRows ?? []) {
    if (isOwnedObjectKey(user.id, row.storage_key)) keys.push(row.storage_key);
    if (row.thumbnail_key && isOwnedObjectKey(user.id, row.thumbnail_key)) {
      keys.push(row.thumbnail_key);
    }
  }

  if (keys.length > 0 && isStorageConfigured()) {
    try {
      await deleteStorageObjects(keys);
    } catch {
      try {
        const admin = createAdminClient();
        await admin.from("cleanup_queue").insert(
          (mediaRows ?? []).map((row) => ({
            user_id: user.id,
            storage_key: row.storage_key,
            thumbnail_key: row.thumbnail_key,
            last_error: "Account deletion R2 cleanup failed",
          }))
        );
      } catch {
        // continue with account deletion
      }
    }
  }

  // 2. Delete Supabase Auth user (cascades all user-owned tables)
  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) {
      return NextResponse.json(
        { error: "Failed to delete user account" },
        { status: 500 }
      );
    }
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Account deletion requires SUPABASE_SERVICE_ROLE_KEY.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json({ deleted: true });
}
