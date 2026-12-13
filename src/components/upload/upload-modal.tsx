"use client";

import React, { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  ChevronLeft,
  ImagePlus,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UploadQueue } from "@/components/upload/upload-queue";
import { UploadProgress } from "@/components/upload/upload-progress";
import { useUploadManager } from "@/components/upload/upload-provider";
import { useAppShell } from "@/components/layout/app-shell";
import { formatBytes } from "@/lib/utils";

const ACCEPT_MEDIA =
  "image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,video/mp4,video/quicktime,video/webm,application/pdf,.heic,.heif,.mov";

export function UploadModal() {
  const router = useRouter();
  const { isUploadModalOpen, closeUploadModal } = useAppShell();
  const { isUploading, overallPercentage, enqueueFiles } = useUploadManager();

  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const phoneInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const stagedBytes = stagedFiles.reduce((sum, f) => sum + f.size, 0);

  const handleConfirmMove = () => {
    if (stagedFiles.length === 0) return;
    enqueueFiles(stagedFiles);
    setStagedFiles([]);
  };

  const handleBackToHome = () => {
    closeUploadModal();
    router.push("/dashboard");
  };

  return (
    <Dialog
      open={isUploadModalOpen}
      onClose={closeUploadModal}
      title="Move to NOMORE"
      maxWidthClass="max-w-md"
      hideCloseButton
    >
      <div className="space-y-4">
        {/* Hidden native inputs */}
        <input
          ref={phoneInputRef}
          type="file"
          multiple
          accept={ACCEPT_MEDIA}
          className="sr-only"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              setStagedFiles((prev) => [
                ...prev,
                ...Array.from(e.target.files!),
              ]);
            }
            e.target.value = "";
          }}
        />

        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*,video/*"
          capture="environment"
          className="sr-only"
          onChange={(e) => {
            if (e.target.files && e.target.files.length > 0) {
              enqueueFiles(Array.from(e.target.files));
            }
            e.target.value = "";
          }}
        />

        {/* Two Apple-style action buttons */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => phoneInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-border-subtle bg-[#F7F8FA] px-4 py-5 text-center transition-all duration-150 hover:bg-[#EEF1F6] active:scale-[0.96] cursor-pointer"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-blue/12 text-accent-blue">
              <ImagePlus className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold tracking-tight text-text-primary">
              Import from Phone
            </span>
          </button>

          <button
            type="button"
            onClick={() => cameraInputRef.current?.click()}
            className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-border-subtle bg-[#F7F8FA] px-4 py-5 text-center transition-all duration-150 hover:bg-[#EEF1F6] active:scale-[0.96] cursor-pointer"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#007AFF] text-white shadow-xs">
              <Camera className="h-5 w-5" />
            </span>
            <span className="text-xs font-semibold tracking-tight text-text-primary">
              Camera
            </span>
          </button>
        </div>

        {/* Staged selection summary */}
        {stagedFiles.length > 0 && (
          <div className="rounded-2xl border border-border-subtle bg-bg-main p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-text-primary">
                  {stagedFiles.length}{" "}
                  {stagedFiles.length === 1 ? "file" : "files"} selected
                </p>
                <p className="text-xs text-text-secondary">
                  {formatBytes(stagedBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStagedFiles([])}
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs text-text-secondary hover:bg-bg-surface hover:text-danger"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            </div>
            <Button
              onClick={handleConfirmMove}
              className="mt-3 w-full"
              size="lg"
            >
              <UploadCloud className="h-4 w-4" />
              Move to NOMORE ({stagedFiles.length})
            </Button>
          </div>
        )}

        {/* Overall progress */}
        {isUploading && (
          <div className="rounded-2xl border border-border-subtle bg-bg-main p-3.5">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-text-primary">
                Uploading...
              </span>
              <span className="text-text-secondary">{overallPercentage}%</span>
            </div>
            <UploadProgress percentage={overallPercentage} />
          </div>
        )}

        {/* Active / recent queue */}
        <UploadQueue />

        {/* Apple-style Back to Home button */}
        <Button
          variant="secondary"
          size="lg"
          onClick={handleBackToHome}
          className="w-full"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Home
        </Button>
      </div>
    </Dialog>
  );
}
