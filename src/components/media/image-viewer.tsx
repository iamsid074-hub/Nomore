"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FolderPlus,
  Heart,
  Trash2,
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
      {/* Clean borderless top header */}
      <div className="flex items-start justify-between gap-3 px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-2">
        <div className="min-w-0 flex-1 pt-1">
          <p className="truncate text-[17px] font-bold tracking-tight text-text-primary">
            {item.original_filename}
          </p>
          <p className="mt-0.5 text-xs font-medium text-text-secondary">
            {formatRelativeDate(item.created_at)} · {formatBytes(item.file_size)}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onDelete(item)}
          aria-label="Delete photo"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FF3B30]/10 text-[#FF3B30] transition-transform hover:bg-[#FF3B30]/15 active:scale-95"
        >
          <Trash2 className="h-4.5 w-4.5" />
        </button>
      </div>

      {/* Full-fit adaptive image canvas */}
      <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 py-2 sm:px-6 sm:py-3">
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
            className="h-auto w-auto max-h-full max-w-full rounded-3xl shadow-[0_12px_36px_rgba(23,25,30,0.10)] select-none"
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
      </div>

      {/* Floating Apple Pill Action Bar with iOS blue Back button */}
      <div className="flex justify-center px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div
          className="flex items-center gap-1.5 rounded-full border border-border-subtle/90 bg-white/92 p-1.5 backdrop-blur-xl"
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
            onClick={onClose}
            className="flex items-center gap-1 rounded-full bg-[#007AFF] px-4 py-2 text-xs font-semibold text-white shadow-xs transition-transform hover:bg-[#0066D6] active:scale-95"
          >
            <ChevronLeft className="h-4 w-4" strokeWidth={2.5} />
            <span>Back</span>
          </button>
        </div>
      </div>
    </div>
  );
}
