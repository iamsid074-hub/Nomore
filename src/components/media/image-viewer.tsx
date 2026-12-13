"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderPlus,
  Heart,
  Info,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { MediaItem } from "@/types/database";
import { formatBytes, formatRelativeDate } from "@/lib/utils";

export function ImageViewer({
  items,
  currentIndex,
  onClose,
  onNavigate,
  onToggleFavorite,
  onAddToAlbum,
  onDelete,
}: {
  items: MediaItem[];
  currentIndex: number;
  onClose: () => void;
  onNavigate: (nextIndex: number) => void;
  onToggleFavorite: (item: MediaItem) => void;
  onAddToAlbum: (item: MediaItem) => void;
  onDelete: (item: MediaItem) => void;
}) {
  const item = items[currentIndex];
  const [fetched, setFetched] = useState<{
    id: string;
    url: string | null;
    done: boolean;
  }>({ id: "", url: null, done: false });
  const [zoomState, setZoomState] = useState<{ id: string; value: number }>({
    id: "",
    value: 1,
  });
  const [showInfo, setShowInfo] = useState(false);

  const zoom = item && zoomState.id === item.id ? zoomState.value : 1;
  const setZoom = (updater: (prev: number) => number) => {
    if (!item) return;
    setZoomState((prev) => ({
      id: item.id,
      value: updater(prev.id === item.id ? prev.value : 1),
    }));
  };

  const signedUrl =
    item && fetched.id === item.id && fetched.url
      ? fetched.url
      : item?.thumbnail_url ?? null;
  const loadingUrl = item ? fetched.id !== item.id || !fetched.done : false;

  useEffect(() => {
    if (!item) return;
    let cancelled = false;
    fetch(`/api/media/${item.id}/url`)
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) {
          setFetched({ id: item.id, url: data.url ?? null, done: true });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setFetched({ id: item.id, url: null, done: true });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [item]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && currentIndex > 0) {
        onNavigate(currentIndex - 1);
      }
      if (e.key === "ArrowRight" && currentIndex < items.length - 1) {
        onNavigate(currentIndex + 1);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [currentIndex, items.length, onClose, onNavigate]);

  if (!item) return null;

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
      {/* Top Bar */}
      <div className="pt-safe flex items-center justify-between gap-2 px-4 py-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{item.original_filename}</p>
          <p className="text-xs text-white/60">
            {formatRelativeDate(item.created_at)} · {formatBytes(item.file_size)}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))}
            disabled={zoom <= 1}
            aria-label="Zoom out"
            className="rounded-xl p-2 text-white/80 hover:bg-white/10 disabled:opacity-40"
          >
            <ZoomOut className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))}
            disabled={zoom >= 3}
            aria-label="Zoom in"
            className="rounded-xl p-2 text-white/80 hover:bg-white/10 disabled:opacity-40"
          >
            <ZoomIn className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowInfo((s) => !s)}
            aria-label="Image details"
            className={`rounded-xl p-2 hover:bg-white/10 ${
              showInfo ? "bg-white/15 text-white" : "text-white/80"
            }`}
          >
            <Info className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="rounded-xl p-2 text-white/80 hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4">
        {currentIndex > 0 && (
          <button
            type="button"
            onClick={() => onNavigate(currentIndex - 1)}
            aria-label="Previous photo"
            className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        {signedUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={signedUrl}
            alt={item.original_filename}
            style={{ transform: `scale(${zoom})` }}
            className="max-h-full max-w-full object-contain transition-transform duration-200 select-none"
          />
        ) : (
          <div className="text-sm text-white/60">
            {loadingUrl ? "Loading image..." : "Preview unavailable"}
          </div>
        )}

        {currentIndex < items.length - 1 && (
          <button
            type="button"
            onClick={() => onNavigate(currentIndex + 1)}
            aria-label="Next photo"
            className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white hover:bg-black/75"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Metadata Drawer */}
        {showInfo && (
          <div className="absolute right-4 bottom-4 z-20 w-72 rounded-2xl border border-white/15 bg-black/85 p-4 text-xs backdrop-blur-md">
            <h3 className="font-semibold text-white">Details</h3>
            <dl className="mt-2.5 space-y-1.5 text-white/75">
              <div className="flex justify-between gap-2">
                <dt>File</dt>
                <dd className="truncate font-medium text-white">
                  {item.original_filename}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Type</dt>
                <dd>{item.mime_type}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Size</dt>
                <dd>{formatBytes(item.file_size)}</dd>
              </div>
              {item.width && item.height && (
                <div className="flex justify-between gap-2">
                  <dt>Dimensions</dt>
                  <dd>
                    {item.width} × {item.height}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <dt>Uploaded</dt>
                <dd>{formatRelativeDate(item.created_at)}</dd>
              </div>
              {item.checksum && (
                <div className="flex justify-between gap-2">
                  <dt>SHA-256</dt>
                  <dd className="font-mono text-[11px]">
                    {item.checksum.slice(0, 12)}…
                  </dd>
                </div>
              )}
            </dl>
          </div>
        )}
      </div>

      {/* Bottom Actions */}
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
