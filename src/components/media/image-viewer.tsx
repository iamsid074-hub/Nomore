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
      className="fixed inset-0 z-50 flex flex-col bg-[#F7F8FA] text-[#17191E]"
    >
      {/* Top Bar */}
      <div className="pt-safe flex items-center justify-between gap-2 border-b border-border-subtle/80 bg-white/85 px-4 py-3 backdrop-blur-xl">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-text-primary">
            {item.original_filename}
          </p>
          <p className="text-xs text-text-secondary">
            {formatRelativeDate(item.created_at)} · {formatBytes(item.file_size)}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.max(1, Number((z - 0.5).toFixed(1))))
            }
            disabled={zoom <= 1}
            aria-label="Zoom out"
            className="rounded-full p-2 text-text-secondary transition-colors hover:bg-bg-main hover:text-text-primary disabled:opacity-35"
          >
            <ZoomOut className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              setZoom((z) => Math.min(3, Number((z + 0.5).toFixed(1))))
            }
            disabled={zoom >= 3}
            aria-label="Zoom in"
            className="rounded-full p-2 text-text-secondary transition-colors hover:bg-bg-main hover:text-text-primary disabled:opacity-35"
          >
            <ZoomIn className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={() => setShowInfo((s) => !s)}
            aria-label="Image details"
            className={`rounded-full p-2 transition-colors ${
              showInfo
                ? "bg-accent-blue/10 text-accent-blue"
                : "text-text-secondary hover:bg-bg-main hover:text-text-primary"
            }`}
          >
            <Info className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close viewer"
            className="ml-1 flex h-8.5 w-8.5 items-center justify-center rounded-full bg-bg-main text-text-primary transition-colors hover:bg-border-subtle/70"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden p-4 sm:p-8">
        {currentIndex > 0 && (
          <button
            type="button"
            onClick={() => onNavigate(currentIndex - 1)}
            aria-label="Previous photo"
            className="absolute left-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-white/90 text-text-primary shadow-sm backdrop-blur-md transition-transform hover:scale-105 active:scale-95"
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
            className="max-h-full max-w-full rounded-2xl object-contain shadow-[0_12px_36px_rgba(23,25,30,0.10)] transition-transform duration-200 select-none"
          />
        ) : (
          <div className="text-sm text-text-secondary">
            {loadingUrl ? "Loading image..." : "Preview unavailable"}
          </div>
        )}

        {currentIndex < items.length - 1 && (
          <button
            type="button"
            onClick={() => onNavigate(currentIndex + 1)}
            aria-label="Next photo"
            className="absolute right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-border-subtle bg-white/90 text-text-primary shadow-sm backdrop-blur-md transition-transform hover:scale-105 active:scale-95"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}

        {/* Metadata Drawer */}
        {showInfo && (
          <div
            className="absolute right-4 bottom-4 z-20 w-72 rounded-2xl border border-border-subtle bg-white/95 p-4 text-xs backdrop-blur-xl"
            style={{ boxShadow: "var(--shadow-elevated)" }}
          >
            <h3 className="font-semibold text-text-primary">Details</h3>
            <dl className="mt-2.5 space-y-1.5 text-text-secondary">
              <div className="flex justify-between gap-2">
                <dt>File</dt>
                <dd className="truncate font-medium text-text-primary">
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

      {/* Floating Apple Pill Action Bar */}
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
