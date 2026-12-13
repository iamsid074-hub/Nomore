import React from "react";
import { requireUser } from "@/lib/auth";
import { attachMediaUrls } from "@/lib/media/queries";
import { RecentlyDeletedClient } from "@/components/trash/recently-deleted-client";
import type { DeletedMediaItem, MediaRow } from "@/types/database";

export const metadata = {
  title: "Recently Deleted",
};

export default async function RecentlyDeletedPage() {
  const { supabase, user } = await requireUser();

  const { data: rows } = await supabase
    .from("deleted_media")
    .select("id, user_id, media_id, deleted_at, expires_at, media:media_id(*)")
    .eq("user_id", user.id)
    .order("deleted_at", { ascending: false });

  const validEntries = (rows ?? []).filter((r) => {
    const m = Array.isArray(r.media) ? r.media[0] : r.media;
    return Boolean(m);
  });

  const mediaRows = validEntries.map((r) =>
    (Array.isArray(r.media) ? r.media[0] : r.media) as MediaRow
  );
  const enriched = await attachMediaUrls(user.id, mediaRows, new Set());

  const items: DeletedMediaItem[] = validEntries.map((entry, idx) => ({
    id: entry.id,
    user_id: entry.user_id,
    media_id: entry.media_id,
    deleted_at: entry.deleted_at,
    expires_at: entry.expires_at,
    media: enriched[idx],
  }));

  return <RecentlyDeletedClient initialItems={items} />;
}
