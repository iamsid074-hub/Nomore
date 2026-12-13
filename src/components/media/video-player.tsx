"use client";

import React, { useEffect, useState } from "react";
import { Download, FolderPlus, Heart, Trash2, X } from "lucide-react";
import type { MediaItem } from "@/types/database";
import { formatBytes, formatDuration, formatRelativeDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";

export function VideoPlayer({
  item,
  onClose,
  onToggleFavorite,
  onAddToAlbum,
  onDelete,
}: {
  item: MediaItem;
  onClose: () => void;
  onToggleFavorite: (item: MediaItem) => void;
  onAddToAlbum: (item: MediaItem) => void;
  onDelete: (item: MediaItem) => void;
}) {
  const [streamState, setStreamState] = useState<{
    id: string;
    url: string | null;
    error: boolean;
  }>({ id: "", url: null, error: false });

  const videoUrl = streamState.id === item.id ? streamState.url : null;
  const playbackError = streamState.id === item.id ? streamState.error : false;

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/media/${item.id}/url`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setStreamState({
            id: item.id,
            url: data.url ?? null,
            error: !data.url,
          });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStreamState({ id: item.id, url: null, error: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [item.id]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const handleDownload = async () => {
    const res = await fetch(`/api/media/${item.id}/url?download=1`);
    const data = await res.json();
    if (data.url) {
      window.open(data.url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.original_filename}
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA] text-[#17191E]"
    >
      <div className="pt-safe flex items-center justify-between gap-2 border-b border-border-subtle/80 bg-white/85 px-4 py-3 backdrop-blur-xl">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-text-primary">
            {item.original_filename}
          </p>
          <p className="text-xs text-text-secondary">
            {formatRelativeDate(item.created_at)} · {formatBytes(item.file_size)}
            {item.duration ? ` · ${formatDuration(item.duration)}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video player"
          className="flex h-8.5 w-8.5 items-center justify-center rounded-full bg-bg-main text-text-primary transition-colors hover:bg-border-subtle/70"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center p-4 sm:p-8">
        {playbackError ? (
          <div className="max-w-sm rounded-3xl border border-border-subtle bg-white p-6 text-center shadow-sm">
            <p className="text-sm font-semibold text-text-primary">
              This video format cannot be played in this browser.
            </p>
            <p className="mt-1.5 text-xs text-text-secondary">
              Your original file ({item.mime_type}) is preserved untouched.
            </p>
            <Button onClick={handleDownload} className="mt-4">
              <Download className="h-4 w-4" />
              Download original
            </Button>
          </div>
        ) : videoUrl ? (
          <video
            src={videoUrl}
            poster={item.thumbnail_url ?? undefined}
            controls
            playsInline
            autoPlay
            onError={() =>
              setStreamState({ id: item.id, url: videoUrl, error: true })
            }
            className="max-h-full max-w-full rounded-2xl bg-black shadow-[0_12px_36px_rgba(23,25,30,0.12)]"
          />
        ) : (
          <p className="text-sm text-text-secondary">Preparing video...</p>
        )}
      </div>

      <div className="pb-[max(1rem,env(safe-area-inset-bottom))] flex justify-center px-4">
        <div
          className="flex items-center gap-2 rounded-full border border-border-subtle/90 bg-white/90 px-3 py-1.5 backdrop-blur-xl"
          style={{
            boxShadow:
              "0 8px 28px rgba(23, 25, 30, 0.10), 0 1px 3px rgba(23, 25, 30, 0.05)",
          }}
        >
          <button
            type="button"
            onClick={() => onToggleFavorite(item)}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-bg-main"
          >
            <Heart
              className={`h-4 w-4 ${
                item.is_favorite ? "fill-[#FF3B30] text-[#FF3B30]" : ""
              }`}
            />
            <span>{item.is_favorite ? "Favorited" : "Favorite"}</span>
          </button>

          <button
            type="button"
            onClick={() => onAddToAlbum(item)}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-bg-main"
          >
            <FolderPlus className="h-4 w-4" />
            <span>Album</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-text-primary transition-colors hover:bg-bg-main"
          >
            <Download className="h-4 w-4" />
            <span>Original</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(item)}
            className="flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#FF3B30] transition-colors hover:bg-[#FF3B30]/10"
          >
            <Trash2 className="h-4 w-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>
    </div>
  );
}
