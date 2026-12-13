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
      className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
    >
      <div className="pt-safe flex items-center justify-between gap-2 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{item.original_filename}</p>
          <p className="text-xs text-white/60">
            {formatRelativeDate(item.created_at)} · {formatBytes(item.file_size)}
            {item.duration ? ` · ${formatDuration(item.duration)}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video player"
          className="rounded-xl p-2 text-white/80 hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex flex-1 items-center justify-center p-4">
        {playbackError ? (
          <div className="max-w-sm rounded-2xl border border-white/15 bg-white/5 p-6 text-center">
            <p className="text-sm font-medium text-white">
              This video format cannot be played directly in this browser.
            </p>
            <p className="mt-1.5 text-xs text-white/70">
              Your original file ({item.mime_type}) is preserved untouched.
              Download it to play locally.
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
            className="max-h-full max-w-full rounded-xl bg-black"
          />
        ) : (
          <p className="text-sm text-white/60">Preparing video stream...</p>
        )}
      </div>

      <div className="pb-safe flex items-center justify-center gap-6 border-t border-white/10 px-4 py-3">
        <button
          type="button"
          onClick={() => onToggleFavorite(item)}
          className="flex flex-col items-center gap-1 text-xs text-white/80 hover:text-white"
        >
          <Heart
            className={`h-5 w-5 ${
              item.is_favorite ? "fill-red-500 text-red-500" : ""
            }`}
          />
          <span>{item.is_favorite ? "Favorited" : "Favorite"}</span>
        </button>

        <button
          type="button"
          onClick={() => onAddToAlbum(item)}
          className="flex flex-col items-center gap-1 text-xs text-white/80 hover:text-white"
        >
          <FolderPlus className="h-5 w-5" />
          <span>Album</span>
        </button>

        <button
          type="button"
          onClick={handleDownload}
          className="flex flex-col items-center gap-1 text-xs text-white/80 hover:text-white"
        >
          <Download className="h-5 w-5" />
          <span>Original</span>
        </button>

        <button
          type="button"
          onClick={() => onDelete(item)}
          className="flex flex-col items-center gap-1 text-xs text-red-400 hover:text-red-300"
        >
          <Trash2 className="h-5 w-5" />
          <span>Delete</span>
        </button>
      </div>
    </div>
  );
}
