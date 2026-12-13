"use client";

import React, { useCallback, useMemo, useState } from "react";
import { Image as ImageIcon, Plus } from "lucide-react";
import type { MediaItem } from "@/types/database";
import { formatDateGroup } from "@/lib/utils";
import { MediaCard } from "@/components/media/media-card";
import { SelectionToolbar } from "@/components/media/selection-toolbar";
import { ImageViewer } from "@/components/media/image-viewer";
import { VideoPlayer } from "@/components/media/video-player";
import { AlbumPickerDialog } from "@/components/media/album-picker-dialog";
import { DeleteConfirmationDialog } from "@/components/ui/delete-confirmation-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast-notifications";
import { useAppShell } from "@/components/layout/app-shell";

export function MediaLibraryView({
  initialItems,
  initialNextCursor,
  fetchUrlBase,
  groupByDate = true,
  emptyTitle = "No media yet",
  emptyDescription = "Move photos and videos from your device into NOMORE.",
  albumId,
  onItemsChanged,
}: {
  initialItems: MediaItem[];
  initialNextCursor: string | null;
  fetchUrlBase: string;
  groupByDate?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  albumId?: string;
  onItemsChanged?: () => void;
}) {
  const { toast } = useToast();
  const { openUploadModal } = useAppShell();

  const [items, setItems] = useState<MediaItem[]>(initialItems);
  const [nextCursor, setNextCursor] = useState<string | null>(initialNextCursor);
  const [loadingMore, setLoadingMore] = useState(false);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectMode, setSelectMode] = useState(false);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [activeVideo, setActiveVideo] = useState<MediaItem | null>(null);
  const [albumPickerIds, setAlbumPickerIds] = useState<string[] | null>(null);
  const [deleteTargetIds, setDeleteTargetIds] = useState<string[] | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [prevInitial, setPrevInitial] = useState(initialItems);
  if (prevInitial !== initialItems) {
    setPrevInitial(initialItems);
    setItems(initialItems);
    setNextCursor(initialNextCursor);
  }

  const photoItems = useMemo(
    () => items.filter((i) => i.media_type === "photo"),
    [items]
  );

  const grouped = useMemo(() => {
    if (!groupByDate) return [{ label: "", items }];
    const map = new Map<string, MediaItem[]>();
    for (const item of items) {
      const label = formatDateGroup(item.created_at);
      const list = map.get(label) ?? [];
      list.push(item);
      map.set(label, list);
    }
    return Array.from(map.entries()).map(([label, list]) => ({
      label,
      items: list,
    }));
  }, [groupByDate, items]);

  const toggleSelect = useCallback((id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleOpenItem = useCallback(
    async (item: MediaItem) => {
      if (item.media_type === "photo") {
        const idx = photoItems.findIndex((p) => p.id === item.id);
        setViewerIndex(idx >= 0 ? idx : 0);
      } else if (item.media_type === "video") {
        setActiveVideo(item);
      } else {
        const res = await fetch(`/api/media/${item.id}/url`);
        const data = await res.json();
        if (data.url) window.open(data.url, "_blank", "noopener,noreferrer");
      }
    },
    [photoItems]
  );

  const handleLoadMore = async () => {
    if (!nextCursor || loadingMore) return;
    setLoadingMore(true);
    try {
      const sep = fetchUrlBase.includes("?") ? "&" : "?";
      const res = await fetch(`${fetchUrlBase}${sep}cursor=${nextCursor}`);
      const data = await res.json();
      if (res.ok && Array.isArray(data.items)) {
        setItems((prev) => [...prev, ...data.items]);
        setNextCursor(data.nextCursor ?? null);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  const handleFavorite = async (targetIds: string[], favorite: boolean) => {
    try {
      const res = await fetch("/api/media/favorite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaIds: targetIds, favorite }),
      });
      if (!res.ok) throw new Error();
      setItems((prev) =>
        prev.map((item) =>
          targetIds.includes(item.id)
            ? { ...item, is_favorite: favorite }
            : item
        )
      );
      toast({
        title: favorite ? "Added to Favorites" : "Removed from Favorites",
        variant: "success",
      });
    } catch {
      toast({
        title: "Could not update favorites",
        variant: "error",
      });
    }
  };

  const handleDownloadSelected = async () => {
    const id = Array.from(selectedIds)[0];
    if (!id) return;
    const res = await fetch(`/api/media/${id}/url?download=1`);
    const data = await res.json();
    if (data.url) {
      window.open(data.url, "_blank", "noopener,noreferrer");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTargetIds || deleteTargetIds.length === 0) return;
    setDeleting(true);
    try {
      const res = await fetch("/api/media/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaIds: deleteTargetIds }),
      });
      if (!res.ok) throw new Error();

      setItems((prev) => prev.filter((i) => !deleteTargetIds.includes(i.id)));
      setSelectedIds(new Set());
      setViewerIndex(null);
      setActiveVideo(null);
      toast({
        title: "Moved to Recently Deleted",
        description: "Recoverable for 30 days.",
        variant: "success",
      });
      onItemsChanged?.();
    } catch {
      toast({
        title: "Failed to delete items",
        variant: "error",
      });
    } finally {
      setDeleting(false);
      setDeleteTargetIds(null);
    }
  };

  const handleRemoveFromAlbum = async () => {
    if (!albumId || selectedIds.size === 0) return;
    const ids = Array.from(selectedIds);
    try {
      const res = await fetch(`/api/albums/${albumId}/media`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaIds: ids }),
      });
      if (!res.ok) throw new Error();
      setItems((prev) => prev.filter((i) => !ids.includes(i.id)));
      setSelectedIds(new Set());
      toast({ title: "Removed from album", variant: "success" });
      onItemsChanged?.();
    } catch {
      toast({ title: "Could not remove from album", variant: "error" });
    }
  };

  if (items.length === 0) {
    return (
      <EmptyState
        icon={ImageIcon}
        title={emptyTitle}
        description={emptyDescription}
        action={
          <Button onClick={openUploadModal}>
            <Plus className="h-4 w-4" />
            Move to NOMORE
          </Button>
        }
      />
    );
  }

  const selectionMode = selectMode || selectedIds.size > 0;

  return (
    <div>
      <div className="mb-3 flex items-center justify-end gap-2">
        {selectionMode ? (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelectedIds(new Set(items.map((i) => i.id)))}
            >
              Select all ({items.length})
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSelectMode(false);
                setSelectedIds(new Set());
              }}
            >
              Done
            </Button>
          </>
        ) : (
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setSelectMode(true)}
          >
            Select
          </Button>
        )}
      </div>

      <SelectionToolbar
        selectedCount={selectedIds.size}
        onClear={() => {
          setSelectMode(false);
          setSelectedIds(new Set());
        }}
        onFavorite={() => handleFavorite(Array.from(selectedIds), true)}
        onAddToAlbum={() => setAlbumPickerIds(Array.from(selectedIds))}
        onDownload={handleDownloadSelected}
        onDelete={() => setDeleteTargetIds(Array.from(selectedIds))}
        onRemoveFromAlbum={albumId ? handleRemoveFromAlbum : undefined}
      />

      <div className="space-y-6">
        {grouped.map((group) => (
          <section key={group.label || "all"}>
            {group.label && (
              <h2 className="mb-2.5 text-sm font-semibold tracking-tight text-text-primary">
                {group.label}
              </h2>
            )}
            <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4 sm:gap-2.5 md:grid-cols-5 lg:grid-cols-6">
              {group.items.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  selected={selectedIds.has(item.id)}
                  selectionMode={selectionMode}
                  onSelectToggle={toggleSelect}
                  onOpen={handleOpenItem}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      {nextCursor && (
        <div className="mt-8 flex justify-center">
          <Button
            variant="secondary"
            onClick={handleLoadMore}
            isLoading={loadingMore}
          >
            Load more
          </Button>
        </div>
      )}

      {viewerIndex !== null && photoItems[viewerIndex] && (
        <ImageViewer
          items={photoItems}
          currentIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onNavigate={setViewerIndex}
          onToggleFavorite={(item) =>
            handleFavorite([item.id], !item.is_favorite)
          }
          onAddToAlbum={(item) => setAlbumPickerIds([item.id])}
          onDelete={(item) => setDeleteTargetIds([item.id])}
        />
      )}

      {activeVideo && (
        <VideoPlayer
          item={activeVideo}
          onClose={() => setActiveVideo(null)}
          onToggleFavorite={(item) =>
            handleFavorite([item.id], !item.is_favorite)
          }
          onAddToAlbum={(item) => setAlbumPickerIds([item.id])}
          onDelete={(item) => setDeleteTargetIds([item.id])}
        />
      )}

      {albumPickerIds && (
        <AlbumPickerDialog
          open={Boolean(albumPickerIds)}
          onClose={() => setAlbumPickerIds(null)}
          mediaIds={albumPickerIds}
          onAdded={() => setSelectedIds(new Set())}
        />
      )}

      <DeleteConfirmationDialog
        open={Boolean(deleteTargetIds)}
        onClose={() => setDeleteTargetIds(null)}
        onConfirm={handleConfirmDelete}
        isLoading={deleting}
        title="Move to Recently Deleted?"
        description="Selected items will stay in Recently Deleted for 30 days before permanent removal."
        confirmLabel="Move to Trash"
      />
    </div>
  );
}
