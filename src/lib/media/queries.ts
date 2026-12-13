import { getR2Env } from "@/lib/env";
import { createPresignedGetUrl, isOwnedObjectKey } from "@/lib/r2/client";
import type { MediaItem, MediaRow } from "@/types/database";

export async function attachMediaUrls(
  userId: string,
  rows: MediaRow[],
  favoriteIds: Set<string>,
  options: { includePreviewUrl?: boolean } = {}
): Promise<MediaItem[]> {
  const r2Configured = getR2Env().isConfigured;

  return Promise.all(
    rows.map(async (row) => {
      let thumbnailUrl: string | null = null;
      let previewUrl: string | null = null;

      if (r2Configured && isOwnedObjectKey(userId, row.storage_key)) {
        const thumbTarget =
          row.thumbnail_key && isOwnedObjectKey(userId, row.thumbnail_key)
            ? row.thumbnail_key
            : row.media_type === "photo"
              ? row.storage_key
              : null;

        if (thumbTarget) {
          thumbnailUrl = await createPresignedGetUrl({
            key: thumbTarget,
            expiresInSeconds: 300,
          }).catch(() => null);
        }

        if (options.includePreviewUrl) {
          previewUrl = await createPresignedGetUrl({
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
