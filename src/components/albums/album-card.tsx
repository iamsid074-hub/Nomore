"use client";

import React from "react";
import Link from "next/link";
import { FolderHeart, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import type { AlbumWithMeta } from "@/types/database";

export function AlbumCard({
  album,
  onRename,
  onDelete,
}: {
  album: AlbumWithMeta;
  onRename: (album: AlbumWithMeta) => void;
  onDelete: (album: AlbumWithMeta) => void;
}) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <div className="group relative rounded-2xl border border-border-subtle bg-bg-surface overflow-hidden transition-colors hover:border-text-secondary/40">
      <Link href={`/albums/${album.id}`} className="block">
        <div className="aspect-[4/3] w-full bg-bg-main overflow-hidden">
          {album.cover_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={album.cover_url}
              alt={album.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-text-secondary">
              <FolderHeart className="h-9 w-9" strokeWidth={1.5} />
            </div>
          )}
        </div>
        <div className="p-3.5">
          <h3 className="truncate text-sm font-semibold text-text-primary">
            {album.name}
          </h3>
          <p className="mt-0.5 text-xs text-text-secondary">
            {album.item_count} {album.item_count === 1 ? "item" : "items"}
          </p>
        </div>
      </Link>

      <div className="absolute top-2 right-2">
        <button
          type="button"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Album options"
          className="flex h-8 w-8 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-xs transition-opacity hover:bg-black/70"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>

        {menuOpen && (
          <div
            onMouseLeave={() => setMenuOpen(false)}
            className="absolute right-0 mt-1 w-36 rounded-xl border border-border-subtle bg-bg-surface p-1 shadow-lg"
          >
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onRename(album);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-text-primary hover:bg-bg-main"
            >
              <Pencil className="h-3.5 w-3.5" />
              Rename
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onDelete(album);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-danger hover:bg-danger/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete album
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
