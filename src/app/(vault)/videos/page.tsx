import React from "react";
import { requireUser } from "@/lib/auth";
import { attachMediaUrls } from "@/lib/media/queries";
import { MediaLibraryView } from "@/components/media/media-library-view";
import { DashboardUploadButton } from "@/components/dashboard/dashboard-actions";
import type { MediaRow } from "@/types/database";

export const metadata = {
  title: "Videos",
};

const PAGE_SIZE = 36;

export default async function VideosPage() {
  const { supabase, user } = await requireUser();

  const [mediaRes, favsRes] = await Promise.all([
    supabase
      .from("media")
      .select("*")
      .eq("user_id", user.id)
      .eq("media_type", "video")
      .eq("upload_status", "completed")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .range(0, PAGE_SIZE),
    supabase.from("favorites").select("media_id").eq("user_id", user.id),
  ]);

  const rows = (mediaRes.data ?? []) as MediaRow[];
  const hasMore = rows.length > PAGE_SIZE;
  const pageRows = hasMore ? rows.slice(0, PAGE_SIZE) : rows;
  const favSet = new Set((favsRes.data ?? []).map((f) => f.media_id));
  const items = await attachMediaUrls(user.id, pageRows, favSet);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            Videos
          </h1>
          <p className="mt-0.5 text-sm text-text-secondary">
            Stored in original format without recompression.
          </p>
        </div>
        <DashboardUploadButton />
      </div>

      <MediaLibraryView
        initialItems={items}
        initialNextCursor={hasMore ? String(PAGE_SIZE) : null}
        fetchUrlBase="/api/media?type=video"
        groupByDate
        emptyTitle="No videos yet"
        emptyDescription="Large videos upload via resumable multipart transfer."
      />
    </div>
  );
}
