"use client";

import React, { useState } from "react";
import { RotateCcw, Trash2 } from "lucide-react";
import type { DeletedMediaItem } from "@/types/database";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { DeleteConfirmationDialog } from "@/components/ui/delete-confirmation-dialog";
import { useToast } from "@/components/ui/toast-notifications";
import { daysUntil, formatBytes, formatRelativeDate } from "@/lib/utils";

export function RecentlyDeletedClient({
  initialItems,
}: {
  initialItems: DeletedMediaItem[];
}) {
  const { toast } = useToast();
  const [items, setItems] = useState<DeletedMediaItem[]>(initialItems);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmPermanentIds, setConfirmPermanentIds] = useState<string[] | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  const toggleSelect = (mediaId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(mediaId)) next.delete(mediaId);
      else next.add(mediaId);
      return next;
    });
  };

  const handleRestore = async (mediaIds: string[]) => {
    if (mediaIds.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/media/restore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaIds }),
      });
      if (!res.ok) throw new Error();
      setItems((prev) => prev.filter((i) => !mediaIds.includes(i.media_id)));
      setSelectedIds(new Set());
      toast({
        title: "Restored to library",
        variant: "success",
      });
    } catch {
      toast({ title: "Could not restore items", variant: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handlePermanentDelete = async () => {
    if (!confirmPermanentIds || confirmPermanentIds.length === 0) return;
    setBusy(true);
    try {
      const res = await fetch("/api/media/permanent-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaIds: confirmPermanentIds }),
      });
      if (!res.ok) throw new Error();
      setItems((prev) =>
        prev.filter((i) => !confirmPermanentIds.includes(i.media_id))
      );
      setSelectedIds(new Set());
      toast({
        title: "Permanently deleted",
        description: "Cloud storage has been freed.",
        variant: "success",
      });
    } catch {
      toast({ title: "Failed to permanently delete", variant: "error" });
    } finally {
      setBusy(false);
      setConfirmPermanentIds(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            Recently Deleted
          </h1>
          <p className="mt-0.5 text-sm text-text-secondary">
            Items remain recoverable until their expiration date. Trashed items
            still count toward storage until permanently deleted.
          </p>
        </div>

        {items.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {selectedIds.size > 0 ? (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={busy}
                  onClick={() => handleRestore(Array.from(selectedIds))}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restore ({selectedIds.size})
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={busy}
                  onClick={() => setConfirmPermanentIds(Array.from(selectedIds))}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete forever ({selectedIds.size})
                </Button>
              </>
            ) : (
              <Button
                variant="danger"
                size="sm"
                disabled={busy}
                onClick={() =>
                  setConfirmPermanentIds(items.map((i) => i.media_id))
                }
              >
                <Trash2 className="h-3.5 w-3.5" />
                Empty trash
              </Button>
            )}
          </div>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={Trash2}
          title="Recently Deleted is empty"
          description="Deleted photos and videos will appear here for 30 days before permanent removal."
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((entry) => {
            const selected = selectedIds.has(entry.media_id);
            const remaining = daysUntil(entry.expires_at);
            return (
              <div
                key={entry.id}
                onClick={() => toggleSelect(entry.media_id)}
                className={`cursor-pointer overflow-hidden rounded-2xl border bg-bg-surface transition-all ${
                  selected
                    ? "border-accent-blue ring-2 ring-accent-blue"
                    : "border-border-subtle hover:border-text-secondary/40"
                }`}
              >
                <div className="relative aspect-square bg-bg-main">
                  {entry.media.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={entry.media.thumbnail_url}
                      alt={entry.media.original_filename}
                      loading="lazy"
                      className="h-full w-full object-cover opacity-85"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center p-2 text-center text-xs text-text-secondary">
                      {entry.media.original_filename}
                    </div>
                  )}
                  <span className="absolute bottom-2 left-2 rounded-md bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white">
                    {remaining}d left
                  </span>
                </div>

                <div className="p-3">
                  <p className="truncate text-xs font-medium text-text-primary">
                    {entry.media.original_filename}
                  </p>
                  <p className="mt-0.5 text-[11px] text-text-secondary">
                    {formatBytes(entry.media.file_size)} · Expires{" "}
                    {formatRelativeDate(entry.expires_at)}
                  </p>
                  <div
                    className="mt-2.5 flex gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="secondary"
                      size="sm"
                      className="flex-1 text-xs"
                      onClick={() => handleRestore([entry.media_id])}
                    >
                      Restore
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-danger hover:bg-danger/10"
                      onClick={() => setConfirmPermanentIds([entry.media_id])}
                      aria-label="Delete permanently"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <DeleteConfirmationDialog
        open={Boolean(confirmPermanentIds)}
        onClose={() => setConfirmPermanentIds(null)}
        onConfirm={handlePermanentDelete}
        isLoading={busy}
        title="Permanently delete?"
        description="This immediately removes the original cloud files and database records. This action cannot be undone."
        confirmLabel="Delete permanently"
      />
    </div>
  );
}
