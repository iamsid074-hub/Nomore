"use client";

import React from "react";
import {
  AlertCircle,
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import { useUploadManager, type UploadTask } from "@/components/upload/upload-provider";
import { UploadProgress } from "@/components/upload/upload-progress";
import { formatBytes } from "@/lib/utils";

function statusLabel(task: UploadTask): string {
  if (task.paused && task.status !== "completed" && task.status !== "failed") {
    return "Paused";
  }
  switch (task.status) {
    case "queued":
      return "Queued";
    case "preparing":
      return "Preparing & hashing...";
    case "uploading":
      return `Uploading · ${task.percentage}%`;
    case "verifying":
      return "Verifying integrity...";
    case "completed":
      return "Verified in vault";
    case "failed":
      return task.error || "Upload failed";
    case "cancelled":
      return "Cancelled";
  }
}

export function UploadQueue() {
  const { tasks, pauseTask, resumeTask, retryTask, cancelTask, clearCompleted } =
    useUploadManager();

  const visibleTasks = tasks.filter((t) => t.status !== "cancelled");
  if (visibleTasks.length === 0) return null;

  const hasCompleted = visibleTasks.some((t) => t.status === "completed");
  const failedTasks = visibleTasks.filter((t) => t.status === "failed");

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-text-secondary">
          Transfer Queue ({visibleTasks.length})
        </span>
        <div className="flex items-center gap-3">
          {failedTasks.length > 1 && (
            <button
              type="button"
              onClick={() => {
                for (const t of failedTasks) {
                  retryTask(t.localId, Boolean(t.isDuplicateWarning));
                }
              }}
              className="text-xs font-medium text-accent-blue hover:underline"
            >
              Retry all ({failedTasks.length})
            </button>
          )}
          {hasCompleted && (
            <button
              type="button"
              onClick={clearCompleted}
              className="text-xs font-medium text-accent-blue hover:underline"
            >
              Clear completed
            </button>
          )}
        </div>
      </div>

      <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
        {visibleTasks.map((task) => (
          <div
            key={task.localId}
            className="rounded-xl border border-border-subtle bg-bg-main p-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-text-primary">
                  {task.fileName}
                </p>
                <p
                  className={`mt-0.5 text-xs ${
                    task.status === "failed"
                      ? "text-danger"
                      : task.status === "completed"
                        ? "text-success"
                        : "text-text-secondary"
                  }`}
                >
                  {formatBytes(task.fileSize)} · {statusLabel(task)}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {task.status === "completed" && (
                  <CheckCircle2 className="h-4.5 w-4.5 text-success" />
                )}

                {task.status === "uploading" && task.mode === "multipart" && !task.paused && (
                  <button
                    type="button"
                    onClick={() => pauseTask(task.localId)}
                    aria-label="Pause upload"
                    className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-surface hover:text-text-primary"
                  >
                    <Pause className="h-3.5 w-3.5" />
                  </button>
                )}

                {task.paused && task.status !== "completed" && task.status !== "failed" && (
                  <button
                    type="button"
                    onClick={() => resumeTask(task.localId)}
                    aria-label="Resume upload"
                    className="rounded-lg p-1.5 text-accent-blue hover:bg-bg-surface"
                  >
                    <Play className="h-3.5 w-3.5" />
                  </button>
                )}

                {task.status === "failed" && (
                  <>
                    <AlertCircle className="h-4 w-4 text-danger" />
                    <button
                      type="button"
                      onClick={() =>
                        retryTask(task.localId, Boolean(task.isDuplicateWarning))
                      }
                      aria-label={
                        task.isDuplicateWarning ? "Upload anyway" : "Retry upload"
                      }
                      title={
                        task.isDuplicateWarning ? "Upload anyway" : "Retry upload"
                      }
                      className="rounded-lg px-2 py-1 text-xs font-medium text-accent-blue hover:bg-bg-surface"
                    >
                      <RotateCcw className="inline h-3.5 w-3.5 mr-1" />
                      {task.isDuplicateWarning ? "Upload anyway" : "Retry"}
                    </button>
                  </>
                )}

                {task.status !== "completed" && (
                  <button
                    type="button"
                    onClick={() => cancelTask(task.localId)}
                    aria-label="Cancel upload"
                    className="rounded-lg p-1.5 text-text-secondary hover:bg-bg-surface hover:text-danger"
                  >
                    {task.status === "failed" ? (
                      <Trash2 className="h-3.5 w-3.5" />
                    ) : (
                      <X className="h-3.5 w-3.5" />
                    )}
                  </button>
                )}
              </div>
            </div>

            {task.status !== "completed" && task.status !== "failed" && (
              <UploadProgress
                percentage={task.percentage}
                status={task.status}
                className="mt-2.5"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
