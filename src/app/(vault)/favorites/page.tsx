import React from "react";
import { requireUser } from "@/lib/auth";
import { attachMediaUrls } from "@/lib/media/queries";
import { MediaLibraryView } from "@/components/media/media-library-view";
import type { MediaRow } from "@/types/database";

export const metadata = {
  title: "Favorites",
};

export default async function FavoritesPage() {
  const { supabase, user } = await requireUser();

  const { data: favs } = await supabase
    .from("favorites")
    .select("media_id")
    .eq("user_id", user.id);

  const favIds = (favs ?? []).map((f) => f.media_id);
  let items: Awaited<ReturnType<typeof attachMediaUrls>> = [];

  if (favIds.length > 0) {
    const { data: rows } = await supabase
      .from("media")
      .select("*")
      .eq("user_id", user.id)
      .eq("upload_status", "completed")
      .is("deleted_at", null)
      .in("id", favIds)
      .order("created_at", { ascending: false });

    items = await attachMediaUrls(
      user.id,
      (rows ?? []) as MediaRow[],
      new Set(favIds)
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          Favorites
        </h1>
        <p className="mt-0.5 text-sm text-text-secondary">
          Your starred photos, videos, and files.
        </p>
      </div>

      <MediaLibraryView
        initialItems={items}
        initialNextCursor={null}
        fetchUrlBase="/api/media?favorites=true"
        groupByDate
        emptyTitle="No favorites yet"
        emptyDescription="Tap the heart icon on any photo or video to keep it here."
      />
    </div>
  );
}
