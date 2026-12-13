"use client";

import React, { useState } from "react";
import { CheckCircle2, Info, Smartphone, Trash2, UploadCloud } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { UploadDropzone } from "@/components/upload/upload-dropzone";
import { UploadQueue } from "@/components/upload/upload-queue";
import { UploadProgress } from "@/components/upload/upload-progress";
import { useUploadManager } from "@/components/upload/upload-provider";
import { useAppShell } from "@/components/layout/app-shell";
import { formatBytes } from "@/lib/utils";

export function UploadModal() {
  const { isUploadModalOpen, closeUploadModal } = useAppShell();
  const {
    tasks,
    isUploading,
    overallPercentage,
    completedCount,
    enqueueFiles,
  } = useUploadManager();

  const [stagedFiles, setStagedFiles] = useState<File[]>([]);
  const [showRemovalGuide, setShowRemovalGuide] = useState(false);

  const stagedBytes = stagedFiles.reduce((sum, f) => sum + f.size, 0);
  const activeQueueTasks = tasks.filter((t) => t.status !== "cancelled");
  const allFinished =
    activeQueueTasks.length > 0 &&
    !isUploading &&
    activeQueueTasks.every(
      (t) => t.status === "completed" || t.status === "failed"
    );

  const handleConfirmMove = () => {
    if (stagedFiles.length === 0) return;
    enqueueFiles(stagedFiles);
    setStagedFiles([]);
  };

  return (
    <Dialog
      open={isUploadModalOpen}
      onClose={closeUploadModal}
      title="Move to NOMORE"
      description="Transfer photos, videos, and files directly to your private cloud vault."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        <UploadDropzone
          onFilesSelected={(files) =>
            setStagedFiles((prev) => [...prev, ...files])
          }
        />

        {/* Staged selection summary before confirming upload */}
        {stagedFiles.length > 0 && (
          <div className="rounded-2xl border border-border-subtle bg-bg-main p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-text-primary">
                  {stagedFiles.length}{" "}
                  {stagedFiles.length === 1 ? "file" : "files"} selected
                </p>
                <p className="text-xs text-text-secondary">
                  Total size: {formatBytes(stagedBytes)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setStagedFiles([])}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-text-secondary hover:bg-bg-surface hover:text-danger"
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
          <div className="rounded-xl border border-border-subtle bg-bg-main p-3">
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-text-primary">
                Uploading to private cloud...
              </span>
              <span className="text-text-secondary">{overallPercentage}%</span>
            </div>
            <UploadProgress percentage={overallPercentage} />
            <p className="mt-2 flex items-start gap-1.5 text-[11px] text-text-secondary">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Keep NOMORE open until verification finishes. Mobile browsers
              pause background uploads if closed.
            </p>
          </div>
        )}

        {/* Active / recent queue */}
        <UploadQueue />

        {/* Honest post-transfer device cleanup guidance */}
        {allFinished && completedCount > 0 && (
          <div className="rounded-2xl border border-success/30 bg-success/5 p-4">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-text-primary">
                  {completedCount}{" "}
                  {completedCount === 1 ? "item verified" : "items verified"} in
                  NOMORE
                </p>
                <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                  Your files are safely stored and verified. NOMORE never
                  deletes originals from your device automatically.
                </p>
                <button
                  type="button"
                  onClick={() => setShowRemovalGuide((v) => !v)}
                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-accent-blue hover:underline"
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  {showRemovalGuide
                    ? "Hide instructions"
                    : "How to remove originals from your phone"}
                </button>
                {showRemovalGuide && (
                  <div className="mt-2.5 space-y-1.5 rounded-xl bg-bg-surface p-3 text-xs text-text-secondary">
                    <p>
                      <strong className="text-text-primary">iPhone / iPad:</strong>{" "}
                      Open the Photos app, select the uploaded items, tap Delete,
                      then empty &ldquo;Recently Deleted&rdquo; if you want to
                      reclaim space immediately.
                    </p>
                    <p>
                      <strong className="text-text-primary">Android:</strong>{" "}
                      Open your Gallery or Google Photos app, select the
                      uploaded items, and tap Delete / Move to Trash.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </Dialog>
  );
}
