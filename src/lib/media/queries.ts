import { isOwnedObjectKey } from "@/lib/r2/client";
import {
  createSignedReadUrl,
  isStorageConfigured,
} from "@/lib/storage/provider";
import type { MediaItem, MediaRow } from "@/types/database";

export async function attachMediaUrls(
  userId: string,
  rows: MediaRow[],
  favoriteIds: Set<string>,
  options: { includePreviewUrl?: boolean } = {}
): Promise<MediaItem[]> {
  const storageConfigured = isStorageConfigured();

  return Promise.all(
    rows.map(async (row) => {
      let thumbnailUrl: string | null = null;
      let previewUrl: string | null = null;

      if (storageConfigured && isOwnedObjectKey(userId, row.storage_key)) {
        const thumbTarget =
          row.thumbnail_key && isOwnedObjectKey(userId, row.thumbnail_key)
            ? row.thumbnail_key
            : row.media_type === "photo"
              ? row.storage_key
              : null;

        if (thumbTarget) {
          thumbnailUrl = await createSignedReadUrl({
            key: thumbTarget,
            expiresInSeconds: 300,
          }).catch(() => null);
        }

        if (options.includePreviewUrl || (row.media_type === "video" && !thumbnailUrl)) {
          previewUrl = await createSignedReadUrl({
            key: row.storage_key,
            expiresInSeconds: 300,
          }).catch(() => null);
        }
      }

      return {
        ...row,
        is_favorite: favoriteIds.has(row.id),
        thumbnail_url: thumbnailUrl,
        preview_url: previewUrl,
      };
    })
  );
}
