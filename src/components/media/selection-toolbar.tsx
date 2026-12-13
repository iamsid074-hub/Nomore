"use client";

import React from "react";
import { Download, FolderPlus, Heart, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SelectionToolbar({
  selectedCount,
  onClear,
  onFavorite,
  onAddToAlbum,
  onDownload,
  onDelete,
  onRemoveFromAlbum,
}: {
  selectedCount: number;
  onClear: () => void;
  onFavorite?: () => void;
  onAddToAlbum?: () => void;
  onDownload?: () => void;
  onDelete?: () => void;
  onRemoveFromAlbum?: () => void;
}) {
  if (selectedCount === 0) return null;

  return (
    <div
      className="sticky top-17 z-20 mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border-subtle bg-bg-surface/95 px-4 py-2.5 backdrop-blur-md"
      style={{ boxShadow: "var(--shadow-elevated)" }}
    >
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onClear}
          className="rounded-lg p-1 text-text-secondary hover:bg-bg-main hover:text-text-primary"
          aria-label="Clear selection"
        >
          <X className="h-4 w-4" />
        </button>
        <span className="text-sm font-medium text-text-primary">
          {selectedCount} selected
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {onFavorite && (
          <Button variant="secondary" size="sm" onClick={onFavorite}>
            <Heart className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Favorite</span>
          </Button>
        )}
        {onAddToAlbum && (
          <Button variant="secondary" size="sm" onClick={onAddToAlbum}>
            <FolderPlus className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Add to album</span>
          </Button>
        )}
        {onDownload && selectedCount === 1 && (
          <Button variant="secondary" size="sm" onClick={onDownload}>
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Download</span>
          </Button>
        )}
        {onRemoveFromAlbum && (
          <Button variant="secondary" size="sm" onClick={onRemoveFromAlbum}>
            <span>Remove from album</span>
          </Button>
        )}
        {onDelete && (
          <Button variant="danger" size="sm" onClick={onDelete}>
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </Button>
        )}
      </div>
    </div>
  );
}
