"use client";

import React, { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function AlbumDialogForm({
  initialName,
  initialDescription,
  submitLabel,
  onClose,
  onSubmit,
}: {
  initialName: string;
  initialDescription: string;
  submitLabel: string;
  onClose: () => void;
  onSubmit: (data: { name: string; description: string }) => Promise<void>;
}) {
  const [name, setName] = useState(initialName);
  const [description, setDescription] = useState(initialDescription);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      await onSubmit({ name: name.trim(), description: description.trim() });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="album-name"
          className="mb-1.5 block text-xs font-medium text-text-secondary"
        >
          Album name
        </label>
        <Input
          id="album-name"
          required
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Summer Trip, Receipts, Family..."
        />
      </div>

      <div>
        <label
          htmlFor="album-desc"
          className="mb-1.5 block text-xs font-medium text-text-secondary"
        >
          Description (optional)
        </label>
        <Input
          id="album-desc"
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Add a short note"
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" isLoading={submitting} disabled={!name.trim()}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function AlbumDialog({
  open,
  onClose,
  initialName = "",
  initialDescription = "",
  title,
  submitLabel,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  initialName?: string;
  initialDescription?: string;
  title: string;
  submitLabel: string;
  onSubmit: (data: { name: string; description: string }) => Promise<void>;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      {open && (
        <AlbumDialogForm
          key={`${initialName}-${initialDescription}`}
          initialName={initialName}
          initialDescription={initialDescription}
          submitLabel={submitLabel}
          onClose={onClose}
          onSubmit={onSubmit}
        />
      )}
    </Dialog>
  );
}
