import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/server";
import { deleteStorageObjects, isStorageConfigured } from "@/lib/storage/provider";

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");

  if (!cronSecret || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const storageReady = isStorageConfigured();
  let purgedExpired = 0;
  let retriedCleanup = 0;

  // 1. Purge expired Recently Deleted items
  const nowIso = new Date().toISOString();
  const { data: expired } = await admin
    .from("deleted_media")
    .select("id, user_id, media_id, media:media_id(storage_key, thumbnail_key)")
    .lt("expires_at", nowIso)
    .limit(200);

  if (expired && expired.length > 0) {
    const affectedUsers = new Set<string>();
    const keys: string[] = [];
    const mediaIds: string[] = [];

    for (const row of expired) {
      affectedUsers.add(row.user_id);
      mediaIds.push(row.media_id);
      const m = Array.isArray(row.media) ? row.media[0] : row.media;
      if (m?.storage_key) keys.push(m.storage_key);
      if (m?.thumbnail_key) keys.push(m.thumbnail_key);
    }

    if (storageReady && keys.length > 0) {
      await deleteStorageObjects(keys).catch(() => {});
    }

    await admin.from("media").delete().in("id", mediaIds);
    for (const uid of affectedUsers) {
      await admin.rpc("reconcile_storage_usage", { p_user_id: uid });
    }
    purgedExpired = mediaIds.length;
  }

  // 2. Retry failed R2 deletions in cleanup_queue
  const { data: queued } = await admin
    .from("cleanup_queue")
    .select("*")
    .lt("attempts", 10)
    .lte("next_retry_at", nowIso)
    .limit(100);

  if (storageReady && queued && queued.length > 0) {
    for (const item of queued) {
      const keys = [item.storage_key, item.thumbnail_key].filter(
        (k): k is string => Boolean(k)
      );
      try {
        await deleteStorageObjects(keys);
        await admin.from("cleanup_queue").delete().eq("id", item.id);
        retriedCleanup += 1;
      } catch (err) {
        const nextRetry = new Date(
          Date.now() + Math.pow(2, item.attempts + 1) * 60_000
        ).toISOString();
        await admin
          .from("cleanup_queue")
          .update({
            attempts: item.attempts + 1,
            last_error: err instanceof Error ? err.message : "Retry failed",
            next_retry_at: nextRetry,
          })
          .eq("id", item.id);
      }
    }
  }

  return NextResponse.json({
    ok: true,
    purgedExpired,
    retriedCleanup,
  });
}
