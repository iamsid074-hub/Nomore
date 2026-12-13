import React from "react";
import { requireUser } from "@/lib/auth";
import { isOwnedObjectKey } from "@/lib/r2/client";
import { createSignedReadUrl, isStorageConfigured } from "@/lib/storage/provider";
import { AlbumsClient } from "@/components/albums/albums-client";
import type { AlbumWithMeta } from "@/types/database";

export const metadata = {
  title: "Albums",
};

export default async function AlbumsPage() {
  const { supabase, user } = await requireUser();

  const { data: albums } = await supabase
    .from("albums")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  const albumList = albums ?? [];
  let enriched: AlbumWithMeta[] = [];

  if (albumList.length > 0) {
    const albumIds = albumList.map((a) => a.id);
    const { data: links } = await supabase
      .from("album_media")
      .select("album_id, media_id, media:media_id(id, storage_key, thumbnail_key, media_type, deleted_at)")
      .eq("user_id", user.id)
      .in("album_id", albumIds);

    const countMap = new Map<string, number>();
    const firstMediaMap = new Map<
      string,
      { storage_key: string; thumbnail_key: string | null; media_type: string }
    >();

    for (const row of links ?? []) {
      const mediaRel = Array.isArray(row.media) ? row.media[0] : row.media;
      if (!mediaRel || mediaRel.deleted_at) continue;
      countMap.set(row.album_id, (countMap.get(row.album_id) ?? 0) + 1);
      if (!firstMediaMap.has(row.album_id)) {
        firstMediaMap.set(row.album_id, mediaRel);
      }
    }

    const storageReady = isStorageConfigured();
    enriched = await Promise.all(
      albumList.map(async (album) => {
        const cover = firstMediaMap.get(album.id) || null;
        let coverUrl: string | null = null;
        if (storageReady && cover) {
          const key =
            cover.thumbnail_key && isOwnedObjectKey(user.id, cover.thumbnail_key)
              ? cover.thumbnail_key
              : cover.media_type === "photo" &&
                  isOwnedObjectKey(user.id, cover.storage_key)
                ? cover.storage_key
                : null;
          if (key) {
            coverUrl = await createSignedReadUrl({
              key,
              expiresInSeconds: 300,
            }).catch(() => null);
          }
        }
        return {
          ...album,
          item_count: countMap.get(album.id) ?? 0,
          cover_url: coverUrl,
        };
      })
    );
  }

  return <AlbumsClient initialAlbums={enriched} />;
}
