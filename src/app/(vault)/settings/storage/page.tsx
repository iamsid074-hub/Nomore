import React from "react";
import Link from "next/link";
import { ArrowLeft, FileText, Film, Image as ImageIcon } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getAppConfig } from "@/lib/env";
import { StorageCard } from "@/components/media/storage-card";
import { SettingsSection } from "@/components/settings/settings-section";
import { formatBytes, formatRelativeDate } from "@/lib/utils";

export const metadata = {
  title: "Storage Management",
};

export default async function StorageSettingsPage() {
  const { supabase, user } = await requireUser();
  const { defaultQuotaBytes } = getAppConfig();

  const [usageRes, allMediaRes, largestRes] = await Promise.all([
    supabase
      .from("storage_usage")
      .select("used_bytes, quota_bytes")
      .eq("user_id", user.id)
      .maybeSingle(),
    supabase
      .from("media")
      .select("media_type, file_size, deleted_at")
      .eq("user_id", user.id)
      .eq("upload_status", "completed"),
    supabase
      .from("media")
      .select("id, original_filename, media_type, file_size, created_at, deleted_at")
      .eq("user_id", user.id)
      .eq("upload_status", "completed")
      .order("file_size", { ascending: false })
      .limit(10),
  ]);

  const usedBytes = usageRes.data?.used_bytes ?? 0;
  const quotaBytes = usageRes.data?.quota_bytes ?? defaultQuotaBytes;

  let photoBytes = 0;
  let videoBytes = 0;
  let docBytes = 0;
  let trashedBytes = 0;

  for (const row of allMediaRes.data ?? []) {
    if (row.deleted_at) {
      trashedBytes += row.file_size;
      continue;
    }
    if (row.media_type === "photo") photoBytes += row.file_size;
    else if (row.media_type === "video") videoBytes += row.file_size;
    else docBytes += row.file_size;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Settings
        </Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text-primary">
          Storage
        </h1>
      </div>

      <StorageCard
        usedBytes={usedBytes}
        quotaBytes={quotaBytes}
        showManageLink={false}
      />

      <SettingsSection title="Storage Breakdown">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-border-subtle bg-bg-main p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <ImageIcon className="h-4 w-4 text-accent-blue" />
              Photos
            </div>
            <p className="mt-1.5 text-base font-semibold text-text-primary">
              {formatBytes(photoBytes)}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-main p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <Film className="h-4 w-4 text-accent-blue" />
              Videos
            </div>
            <p className="mt-1.5 text-base font-semibold text-text-primary">
              {formatBytes(videoBytes)}
            </p>
          </div>
          <div className="rounded-xl border border-border-subtle bg-bg-main p-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-text-secondary">
              <FileText className="h-4 w-4 text-accent-blue" />
              Documents
            </div>
            <p className="mt-1.5 text-base font-semibold text-text-primary">
              {formatBytes(docBytes)}
            </p>
          </div>
        </div>
        {trashedBytes > 0 && (
          <p className="mt-3 text-xs text-text-secondary">
            Items in{" "}
            <Link
              href="/recently-deleted"
              className="font-medium text-accent-blue hover:underline"
            >
              Recently Deleted
            </Link>{" "}
            currently use {formatBytes(trashedBytes)}.
          </p>
        )}
      </SettingsSection>

      <SettingsSection
        title="Largest Files"
        description="Your largest stored items in NOMORE."
      >
        {(largestRes.data ?? []).length === 0 ? (
          <p className="text-xs text-text-secondary">No files uploaded yet.</p>
        ) : (
          <ul className="divide-y divide-border-subtle">
            {(largestRes.data ?? []).map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 py-2.5 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-text-primary">
                    {item.original_filename}
                    {item.deleted_at ? " (In Trash)" : ""}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {item.media_type} · {formatRelativeDate(item.created_at)}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-xs font-medium text-text-primary">
                  {formatBytes(item.file_size)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>
    </div>
  );
}
