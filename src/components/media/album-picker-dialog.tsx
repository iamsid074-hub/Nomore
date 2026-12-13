"use client";

import React, { useEffect, useState } from "react";
import { FolderPlus, Plus } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast-notifications";
import type { AlbumWithMeta } from "@/types/database";

export function AlbumPickerDialog({
  open,
  onClose,
  mediaIds,
  onAdded,
}: {
  open: boolean;
  onClose: () => void;
  mediaIds: string[];
  onAdded?: () => void;
}) {
  const { toast } = useToast();
  const [albums, setAlbums] = useState<AlbumWithMeta[]>([]);
  const [loading, setLoading] = useState(false);
  const [newName, setNewName] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!open) return;
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const r = await fetch("/api/albums");
        const data = await r.json();
        if (active) setAlbums(data.albums ?? []);
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [open]);

  const addToAlbum = async (albumId: string, albumName: string) => {
    try {
      const res = await fetch(`/api/albums/${albumId}/media`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mediaIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add to album");
      toast({
        title: `Added to "${albumName}"`,
        description: `${mediaIds.length} ${mediaIds.length === 1 ? "item" : "items"} referenced without duplicating files.`,
        variant: "success",
      });
      onAdded?.();
      onClose();
    } catch (err) {
      toast({
        title: "Could not add to album",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    }
  };

  const handleCreateAndAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    setCreating(true);
    try {
      const res = await fetch("/api/albums", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.album) {
        throw new Error(data.error || "Failed to create album");
      }
      setNewName("");
      await addToAlbum(data.album.id, data.album.name);
    } catch (err) {
      toast({
        title: "Failed to create album",
        description: err instanceof Error ? err.message : "Try again",
        variant: "error",
      });
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add to Album"
      description="Albums reference your existing media without creating duplicate copies."
    >
      <div className="space-y-4">
        <form onSubmit={handleCreateAndAdd} className="flex gap-2">
          <Input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New album name..."
            maxLength={120}
          />
          <Button type="submit" isLoading={creating} disabled={!newName.trim()}>
            <Plus className="h-4 w-4" />
            Create
          </Button>
        </form>

        <div className="max-h-60 space-y-1.5 overflow-y-auto">
          {loading ? (
            <p className="py-4 text-center text-xs text-text-secondary">
              Loading albums...
            </p>
          ) : albums.length === 0 ? (
            <p className="py-4 text-center text-xs text-text-secondary">
              No albums yet. Create one above.
            </p>
          ) : (
            albums.map((album) => (
              <button
                key={album.id}
                type="button"
                onClick={() => addToAlbum(album.id, album.name)}
                className="flex w-full items-center justify-between rounded-xl border border-border-subtle bg-bg-main px-3.5 py-2.5 text-left transition-colors hover:border-accent-blue"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FolderPlus className="h-4 w-4 shrink-0 text-accent-blue" />
                  <span className="truncate text-sm font-medium text-text-primary">
                    {album.name}
                  </span>
                </div>
                <span className="ml-2 shrink-0 text-xs text-text-secondary">
                  {album.item_count}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </Dialog>
  );
}
