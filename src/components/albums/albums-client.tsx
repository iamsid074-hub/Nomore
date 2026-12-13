"use client";

import React, { useState } from "react";
import { FolderHeart, Plus } from "lucide-react";
import type { AlbumWithMeta } from "@/types/database";
import { AlbumCard } from "@/components/albums/album-card";
import { AlbumDialog } from "@/components/albums/album-dialog";
import { DeleteConfirmationDialog } from "@/components/ui/delete-confirmation-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast-notifications";

export function AlbumsClient({
  initialAlbums,
}: {
  initialAlbums: AlbumWithMeta[];
}) {
  const { toast } = useToast();
  const [albums, setAlbums] = useState<AlbumWithMeta[]>(initialAlbums);
  const [createOpen, setCreateOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<AlbumWithMeta | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AlbumWithMeta | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleCreate = async (data: { name: string; description: string }) => {
    const res = await fetch("/api/albums", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({
        title: "Could not create album",
        description: json.error,
        variant: "error",
      });
      return;
    }
    setAlbums((prev) => [
      { ...json.album, item_count: 0, cover_url: null },
      ...prev,
    ]);
    toast({ title: `Album "${data.name}" created`, variant: "success" });
  };

  const handleRename = async (data: { name: string; description: string }) => {
    if (!renameTarget) return;
    const res = await fetch(`/api/albums/${renameTarget.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    const json = await res.json();
    if (!res.ok) {
      toast({
        title: "Could not rename album",
        description: json.error,
        variant: "error",
      });
      return;
    }
    setAlbums((prev) =>
      prev.map((a) =>
        a.id === renameTarget.id
          ? { ...a, name: json.album.name, description: json.album.description }
          : a
      )
    );
    toast({ title: "Album updated", variant: "success" });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/albums/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      setAlbums((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      toast({
        title: "Album deleted",
        description: "Your photos and videos remain safe in your library.",
        variant: "success",
      });
    } catch {
      toast({ title: "Failed to delete album", variant: "error" });
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            Albums
          </h1>
          <p className="mt-0.5 text-sm text-text-secondary">
            Organize your vault without duplicating files.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          New album
        </Button>
      </div>

      {albums.length === 0 ? (
        <EmptyState
          icon={FolderHeart}
          title="No albums yet"
          description="Create albums to group photos and videos. Deleting an album never deletes its media."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="h-4 w-4" />
              Create album
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {albums.map((album) => (
            <AlbumCard
              key={album.id}
              album={album}
              onRename={setRenameTarget}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      <AlbumDialog
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Album"
        submitLabel="Create album"
        onSubmit={handleCreate}
      />

      <AlbumDialog
        open={Boolean(renameTarget)}
        onClose={() => setRenameTarget(null)}
        title="Rename Album"
        submitLabel="Save"
        initialName={renameTarget?.name ?? ""}
        initialDescription={renameTarget?.description ?? ""}
        onSubmit={handleRename}
      />

      <DeleteConfirmationDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        isLoading={deleting}
        title={`Delete "${deleteTarget?.name}"?`}
        description="This only removes the album collection. All photos and videos inside remain in your library."
        confirmLabel="Delete album"
      />
    </div>
  );
}
