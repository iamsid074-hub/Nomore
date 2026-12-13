import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { attachMediaUrls } from "@/lib/media/queries";
import { MediaLibraryView } from "@/components/media/media-library-view";
import type { MediaRow } from "@/types/database";

export const metadata = {
  title: "Album",
};

export default async function AlbumDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase, user } = await requireUser();

  const { data: album } = await supabase
    .from("albums")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!album) {
    notFound();
  }

  const { data: links } = await supabase
    .from("album_media")
    .select("media_id")
    .eq("album_id", id)
    .eq("user_id", user.id);

  const mediaIds = (links ?? []).map((l) => l.media_id);
  let items: Awaited<ReturnType<typeof attachMediaUrls>> = [];

  if (mediaIds.length > 0) {
    const [mediaRes, favsRes] = await Promise.all([
      supabase
        .from("media")
        .select("*")
        .eq("user_id", user.id)
        .eq("upload_status", "completed")
        .is("deleted_at", null)
        .in("id", mediaIds)
        .order("created_at", { ascending: false }),
      supabase.from("favorites").select("media_id").eq("user_id", user.id),
    ]);

    const favSet = new Set((favsRes.data ?? []).map((f) => f.media_id));
    items = await attachMediaUrls(
      user.id,
      (mediaRes.data ?? []) as MediaRow[],
      favSet
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <Link
          href="/albums"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Albums
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text-primary">
          {album.name}
        </h1>
        {album.description && (
          <p className="mt-1 text-sm text-text-secondary">
            {album.description}
          </p>
        )}
      </div>

      <MediaLibraryView
        initialItems={items}
        initialNextCursor={null}
        fetchUrlBase={`/api/media?albumId=${album.id}`}
        groupByDate={false}
        albumId={album.id}
        emptyTitle="This album is empty"
        emptyDescription="Select photos or videos from your library and add them to this album."
      />
    </div>
  );
}
