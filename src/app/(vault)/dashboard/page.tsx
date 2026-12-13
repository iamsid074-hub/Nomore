import React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FileText,
  FolderHeart,
  Image as ImageIcon,
  Video,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAppConfig } from "@/lib/env";
import { attachMediaUrls } from "@/lib/media/queries";
import { Card } from "@/components/ui/card";
import { StorageCard } from "@/components/media/storage-card";
import { DashboardUploadButton } from "@/components/dashboard/dashboard-actions";
import { MediaLibraryView } from "@/components/media/media-library-view";
import { formatBytes, formatRelativeDate } from "@/lib/utils";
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

  const [
    usageRes,
    photoCountRes,
    videoCountRes,
    totalCountRes,
    recentMediaRes,
    albumsRes,
    sessionsRes,
    favsRes,
  ] = await Promise.all([
    supabase
      .from("storage_usage")
      .select("used_bytes, quota_bytes")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("media")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("media_type", "photo")
      .eq("upload_status", "completed")
      .is("deleted_at", null),
    supabase
      .from("media")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("media_type", "video")
      .eq("upload_status", "completed")
      .is("deleted_at", null),
    supabase
      .from("media")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("upload_status", "completed")
      .is("deleted_at", null),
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
    supabase
      .from("upload_sessions")
      .select("id, status, expected_size, created_at, media:media_id(original_filename)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5),
    supabase.from("favorites").select("media_id").eq("user_id", user.id),
  ]);

  const usedBytes = usageRes.data?.used_bytes ?? 0;
  const quotaBytes = usageRes.data?.quota_bytes ?? defaultQuotaBytes;
  const photoCount = photoCountRes.count ?? 0;
  const videoCount = videoCountRes.count ?? 0;
  const totalCount = totalCountRes.count ?? 0;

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
      {/* Header row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            {getGreeting()}, {firstName}
          </h1>
          <p className="mt-0.5 text-sm text-text-secondary">
            Everything personal. One private place.
          </p>
        </div>
        <DashboardUploadButton />
      </div>

      {/* Storage & Counts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <StorageCard usedBytes={usedBytes} quotaBytes={quotaBytes} />
        </div>

        <div className="grid grid-cols-3 gap-3 lg:grid-cols-1">
          <Link href="/photos">
            <Card className="flex items-center justify-between p-4 transition-colors hover:border-accent-blue/60">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue">
                  <ImageIcon className="h-4 w-4" />
                </div>
                <span className="text-xs font-medium text-text-secondary sm:text-sm">
                  Photos
                </span>
              </div>
              <span className="text-base font-semibold text-text-primary">
                {photoCount}
              </span>
            </Card>
          </Link>

          <Link href="/videos">
            <Card className="flex items-center justify-between p-4 transition-colors hover:border-accent-blue/60">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue">
                  <Video className="h-4 w-4" />
                </div>
                <span className="text-xs font-medium text-text-secondary sm:text-sm">
                  Videos
                </span>
              </div>
              <span className="text-base font-semibold text-text-primary">
                {videoCount}
              </span>
            </Card>
          </Link>

          <Link href="/search">
            <Card className="flex items-center justify-between p-4 transition-colors hover:border-accent-blue/60">
              <div className="flex items-center gap-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-blue/10 text-accent-blue">
                  <FileText className="h-4 w-4" />
                </div>
                <span className="text-xs font-medium text-text-secondary sm:text-sm">
                  All Files
                </span>
              </div>
              <span className="text-base font-semibold text-text-primary">
                {totalCount}
              </span>
            </Card>
          </Link>
        </div>
      </div>

      {/* Album Shortcuts & Upload Activity */}
      <div className="grid gap-4 lg:grid-cols-2">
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
              No albums yet. Group photos and videos without duplicating files.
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

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-text-primary">
            Recent Upload Activity
          </h2>
          {(sessionsRes.data ?? []).length === 0 ? (
            <p className="mt-4 text-xs text-text-secondary">
              No recent transfers yet.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {(sessionsRes.data ?? []).map((s) => {
                const mediaRel = Array.isArray(s.media)
                  ? s.media[0]
                  : s.media;
                return (
                  <li
                    key={s.id}
                    className="flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      {s.status === "completed" ? (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                      ) : (
                        <Clock className="h-4 w-4 shrink-0 text-text-secondary" />
                      )}
                      <span className="truncate font-medium text-text-primary">
                        {mediaRel?.original_filename || "Upload"}
                      </span>
                    </div>
                    <span className="shrink-0 text-text-secondary">
                      {formatBytes(s.expected_size)} ·{" "}
                      {formatRelativeDate(s.created_at)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      {/* Recent Uploads Grid */}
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
          emptyDescription="Tap Move to NOMORE to transfer photos and videos from your device."
        />
      </section>
    </div>
  );
}
