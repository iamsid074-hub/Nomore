"use client";

import React, { useRef, useState } from "react";
import { UploadCloud } from "lucide-react";
import { cn } from "@/lib/utils";

const ACCEPT_STRING =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,video/mp4,video/quicktime,video/webm,application/pdf,.heic,.heif,.mov";

export function UploadDropzone({
  onFilesSelected,
  className,
}: {
  onFilesSelected: (files: File[]) => void;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    onFilesSelected(Array.from(list));
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
        isDragging
          ? "border-accent-blue bg-accent-blue/5"
          : "border-border-subtle bg-bg-main hover:border-accent-blue/60",
        className
      )}
    >
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPT_STRING}
        className="sr-only"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-blue/10 text-accent-blue">
        <UploadCloud className="h-6 w-6" />
      </div>
      <p className="mt-4 text-sm font-medium text-text-primary">
        Add Media from your device
      </p>
      <p className="mt-1 text-xs text-text-secondary">
        Tap to choose photos, videos, or PDFs — or drag and drop here.
      </p>
      <p className="mt-2 text-[11px] text-text-secondary">
        JPG, PNG, WebP, GIF, HEIC, MP4, MOV, WebM, PDF · Up to 5 GB per file
      </p>
    </div>
  );
}
