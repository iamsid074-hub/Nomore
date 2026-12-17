"use client";

import React from "react";
import { Check, FileText, Film, Heart, Image as ImageIcon, Play } from "lucide-react";
import { cn, formatDuration } from "@/lib/utils";
import type { MediaItem } from "@/types/database";

export function MediaCard({
  item,
  selected,
  selectionMode,
  onSelectToggle,
  onOpen,
}: {
  item: MediaItem;
  selected: boolean;
  selectionMode: boolean;
  onSelectToggle: (id: string) => void;
  onOpen: (item: MediaItem) => void;
}) {
  const handleClick = () => {
    if (selectionMode) {
      onSelectToggle(item.id);
    } else {
      onOpen(item);
    }
  };

  return (
    <div
      className={cn(
        "group relative aspect-square overflow-hidden rounded-xl border bg-bg-surface transition-all duration-150",
        selected
          ? "border-accent-blue ring-2 ring-accent-blue"
          : "border-border-subtle hover:border-text-secondary/40"
      )}
    >
      <button
        type="button"
        onClick={handleClick}
        className="h-full w-full cursor-pointer text-left focus-visible:outline-none"
        aria-label={item.original_filename}
      >
        {item.thumbnail_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.thumbnail_url}
            alt={item.original_filename}
            loading="lazy"
            decoding="async"
            className={cn(
              "h-full w-full object-cover transition-transform duration-200",
              !selectionMode && "group-hover:scale-[1.03]",
              selected && "scale-[0.94] rounded-lg"
            )}
          />
        ) : item.media_type === "video" && item.preview_url ? (
          <video
            src={`${item.preview_url}#t=0.5`}
            preload="metadata"
            muted
            playsInline
            className={cn(
              "pointer-events-none h-full w-full object-cover transition-transform duration-200",
              !selectionMode && "group-hover:scale-[1.03]",
              selected && "scale-[0.94] rounded-lg"
            )}
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-bg-main p-2 text-center text-text-secondary">
            {item.media_type === "video" ? (
              <Film className="h-6 w-6" />
            ) : item.media_type === "document" ? (
              <FileText className="h-6 w-6" />
            ) : (
              <ImageIcon className="h-6 w-6" />
            )}
            <span className="mt-1.5 line-clamp-2 w-full px-1 text-[10px] leading-tight">
              {item.original_filename}
            </span>
          </div>
        )}
      </button>

      {/* Video duration / play badge */}
      {item.media_type === "video" && (
        <div className="pointer-events-none absolute right-1.5 bottom-1.5 flex items-center gap-1 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white backdrop-blur-xs">
          <Play className="h-2.5 w-2.5 fill-current" />
          {item.duration && item.duration > 0 ? formatDuration(item.duration) : null}
        </div>
      )}

      {/* Favorite indicator */}
      {item.is_favorite && !selectionMode && (
        <div className="pointer-events-none absolute bottom-1.5 left-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/55 text-white">
          <Heart className="h-3 w-3 fill-current" />
        </div>
      )}

      {/* Selection checkbox */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onSelectToggle(item.id);
        }}
        aria-label={selected ? "Deselect item" : "Select item"}
        className={cn(
          "absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full border transition-opacity",
          selected
            ? "border-accent-blue bg-accent-blue text-white opacity-100"
            : selectionMode
              ? "border-white/80 bg-black/35 text-transparent opacity-100"
              : "border-white/80 bg-black/35 text-transparent opacity-0 group-hover:opacity-100"
        )}
      >
        <Check className="h-3.5 w-3.5" strokeWidth={2.6} />
      </button>
    </div>
  );
}
