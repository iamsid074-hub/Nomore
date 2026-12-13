import React from "react";
import Link from "next/link";
import { FolderHeart } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAppConfig } from "@/lib/env";
import { attachMediaUrls } from "@/lib/media/queries";
import { Card } from "@/components/ui/card";
import { StorageCard } from "@/components/media/storage-card";
import { DashboardUploadButton } from "@/components/dashboard/dashboard-actions";
import { MediaLibraryView } from "@/components/media/media-library-view";
import type { MediaRow } from "@/types/database";

export const metadata = {
  title: "Dashboard",
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export default async function DashboardPage() {
  const { supabase, user, profile } = await requireUser();
  const { defaultQuotaBytes } = getAppConfig();

  const [usageRes, recentMediaRes, albumsRes, favsRes] = await Promise.all([
    supabase
      .from("storage_usage")
      .select("used_bytes, quota_bytes")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("media")
      .select("*")
      .eq("user_id", user.id)
      .eq("upload_status", "completed")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(12),
    supabase
      .from("albums")
      .select("id, name, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false })
      .limit(4),
    supabase.from("favorites").select("media_id").eq("user_id", user.id),
  ]);

  const usedBytes = usageRes.data?.used_bytes ?? 0;
  const quotaBytes = usageRes.data?.quota_bytes ?? defaultQuotaBytes;

  const favSet = new Set((favsRes.data ?? []).map((f) => f.media_id));
  const recentItems = await attachMediaUrls(
    user.id,
    (recentMediaRes.data ?? []) as MediaRow[],
    favSet
  );

  const firstName =
    profile.displayName || user.email?.split("@")[0] || "there";

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          {getGreeting()}, {firstName}
        </h1>
        <DashboardUploadButton />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <StorageCard usedBytes={usedBytes} quotaBytes={quotaBytes} />

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-text-primary">
              Albums
            </h2>
            <Link
              href="/albums"
              className="text-xs font-medium text-accent-blue hover:underline"
            >
              View all
            </Link>
          </div>
          {(albumsRes.data ?? []).length === 0 ? (
            <p className="mt-4 text-xs text-text-secondary">
              No albums yet.
            </p>
          ) : (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              {(albumsRes.data ?? []).map((album) => (
                <Link
                  key={album.id}
                  href={`/albums/${album.id}`}
                  className="flex items-center gap-2.5 rounded-xl border border-border-subtle bg-bg-main p-3 transition-colors hover:border-accent-blue/60"
                >
                  <FolderHeart className="h-4 w-4 shrink-0 text-accent-blue" />
                  <span className="truncate text-sm font-medium text-text-primary">
                    {album.name}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold tracking-tight text-text-primary">
            Recent Uploads
          </h2>
          <Link
            href="/photos"
            className="text-xs font-medium text-accent-blue hover:underline"
          >
            Open library
          </Link>
        </div>

        <MediaLibraryView
          initialItems={recentItems}
          initialNextCursor={null}
          fetchUrlBase="/api/media"
          groupByDate={false}
          emptyTitle="Your vault is empty"
          emptyDescription="Tap Move to NOMORE to upload your media."
        />
      </section>
    </div>
  );
}
