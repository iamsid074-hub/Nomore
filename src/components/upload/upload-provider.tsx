"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import {
  computeFileChecksum,
  generateMediaThumbnail,
  validateClientFile,
} from "@/lib/upload/client-helpers";
import { useToast } from "@/components/ui/toast-notifications";
import type { UploadStatus } from "@/types/database";

export interface UploadTask {
  localId: string;
  file: File;
  fileName: string;
  fileSize: number;
  fileType: string;
  status: UploadStatus;
  uploadedBytes: number;
  totalBytes: number;
  percentage: number;
  error: string | null;
  retryCount: number;
  sessionId: string | null;
  mediaId: string | null;
  idempotencyKey: string;
  paused: boolean;
  isDuplicateWarning?: boolean;
  mode?: "single" | "multipart";
  partSize?: number;
  totalParts?: number;
  completedParts: Array<{ PartNumber: number; ETag: string }>;
  checksum?: string;
  width?: number;
  height?: number;
  duration?: number;
}

interface UploadContextValue {
  tasks: UploadTask[];
  isUploading: boolean;
  overallPercentage: number;
  completedCount: number;
  enqueueFiles: (files: FileList | File[]) => void;
  pauseTask: (localId: string) => void;
  resumeTask: (localId: string) => void;
  retryTask: (localId: string, allowDuplicate?: boolean) => void;
  cancelTask: (localId: string) => Promise<void>;
  clearCompleted: () => void;
}

const UploadContext = createContext<UploadContextValue | undefined>(undefined);

const MAX_CONCURRENT_FILES = 2;
const MAX_CONCURRENT_PARTS = 3;

function putWithProgress(
  url: string,
  body: Blob,
  contentType: string | null,
  onProgress: (loaded: number) => void,
  registerXhr: (xhr: XMLHttpRequest) => void
): Promise<{ etag: string }> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    registerXhr(xhr);
    xhr.open("PUT", url, true);
    if (contentType) {
      xhr.setRequestHeader("Content-Type", contentType);
    }

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable) {
        onProgress(evt.loaded);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const etag = xhr.getResponseHeader("ETag") || `"part"`;
        resolve({ etag });
      } else {
        reject(new Error(`Storage upload failed (HTTP ${xhr.status})`));
      }
    };

    xhr.onerror = () => {
      reject(new Error("Network error while uploading to cloud storage."));
    };

    xhr.onabort = () => {
      reject(new Error("UPLOAD_ABORTED"));
    };

    xhr.send(body);
  });
}

export function UploadProvider({ children }: { children: React.ReactNode }) {
  const [tasks, setTasks] = useState<UploadTask[]>([]);
  const activeXhrsRef = useRef<Map<string, Set<XMLHttpRequest>>>(new Map());
  const runningCountRef = useRef(0);
  const tasksRef = useRef<UploadTask[]>([]);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    tasksRef.current = tasks;
  }, [tasks]);

  const updateTask = useCallback(
    (localId: string, updater: (prev: UploadTask) => UploadTask) => {
      setTasks((prev) =>
        prev.map((t) => (t.localId === localId ? updater(t) : t))
      );
    },
    []
  );

  const abortXhrsForTask = useCallback((localId: string) => {
    const set = activeXhrsRef.current.get(localId);
    if (!set) return;
    for (const xhr of set) {
      xhr.abort();
    }
    set.clear();
  }, []);

  const registerXhr = useCallback((localId: string, xhr: XMLHttpRequest) => {
    let set = activeXhrsRef.current.get(localId);
    if (!set) {
      set = new Set();
      activeXhrsRef.current.set(localId, set);
    }
    set.add(xhr);
  }, []);

  const processTask = useCallback(
    async (localId: string, allowDuplicate = false) => {
      const task = tasksRef.current.find((t) => t.localId === localId);
      if (!task || task.paused || task.status === "cancelled") return;

      runningCountRef.current += 1;

      try {
        updateTask(localId, (t) => ({
          ...t,
          status: "preparing",
          error: null,
          isDuplicateWarning: false,
        }));

        // 1. Validate file signature & type
        const validation = await validateClientFile(task.file);
        if (!validation.valid || !validation.mimeType || !validation.mediaType) {
          throw new Error(validation.error || "Invalid file.");
        }

        // 2. Compute checksum & thumbnail
        const [checksum, thumb] = await Promise.all([
          task.checksum
            ? Promise.resolve(task.checksum)
            : computeFileChecksum(task.file),
          generateMediaThumbnail(task.file, validation.mediaType),
        ]);

        if (tasksRef.current.find((t) => t.localId === localId)?.paused) {
          return;
        }

        // 3. Init upload session (or resume existing multipart session)
        let sessionId = task.sessionId;
        let mediaId = task.mediaId;
        let mode = task.mode;
        let partSize = task.partSize;
        let totalParts = task.totalParts;
        let singleUploadUrl: string | null = null;
        let thumbnailUploadUrl: string | null = null;

        if (!sessionId || mode !== "multipart") {
          const initRes = await fetch("/api/uploads/init", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              filename: task.fileName,
              mimeType: validation.mimeType,
              fileSize: task.fileSize,
              checksum,
              idempotencyKey: task.idempotencyKey,
              thumbnailSize: thumb.blob ? thumb.blob.size : undefined,
              thumbnailMime: thumb.mime,
              width: thumb.width,
              height: thumb.height,
              duration: thumb.duration,
              allowDuplicate,
            }),
          });

          const initData = await initRes.json();
          if (!initRes.ok) {
            if (initRes.status === 409 && initData.duplicate) {
              updateTask(localId, (t) => ({
                ...t,
                status: "failed",
                isDuplicateWarning: true,
                error: initData.error,
              }));
              return;
            }
            throw new Error(initData.error || "Failed to initialize upload.");
          }

          if (initData.alreadyCompleted) {
            updateTask(localId, (t) => ({
              ...t,
              status: "completed",
              uploadedBytes: t.totalBytes,
              percentage: 100,
              mediaId: initData.mediaId,
            }));
            return;
          }

          sessionId = initData.sessionId;
          mediaId = initData.mediaId;
          mode = initData.mode;
          partSize = initData.partSize;
          totalParts = initData.totalParts;
          singleUploadUrl = initData.uploadUrl ?? null;
          thumbnailUploadUrl = initData.thumbnailUploadUrl ?? null;

          updateTask(localId, (t) => ({
            ...t,
            sessionId,
            mediaId,
            mode,
            partSize,
            totalParts,
            checksum,
            width: thumb.width,
            height: thumb.height,
            duration: thumb.duration,
          }));
        }

        // Upload thumbnail if generated and URL provided
        if (thumb.blob && thumbnailUploadUrl) {
          await putWithProgress(
            thumbnailUploadUrl,
            thumb.blob,
            thumb.mime ?? "image/webp",
            () => {},
            (xhr) => registerXhr(localId, xhr)
          ).catch(() => {
            // Thumbnail upload failure should not fail the original file upload
          });
        }

        updateTask(localId, (t) => ({ ...t, status: "uploading" }));

        let finalParts: Array<{ PartNumber: number; ETag: string }> | undefined;

        if (mode === "single" && singleUploadUrl) {
          await putWithProgress(
            singleUploadUrl,
            task.file,
            validation.mimeType,
            (loaded) => {
              const pct = Math.min(
                99,
                Math.round((loaded / task.totalBytes) * 100)
              );
              updateTask(localId, (t) => ({
                ...t,
                uploadedBytes: loaded,
                percentage: pct,
              }));
            },
            (xhr) => registerXhr(localId, xhr)
          );
        } else if (mode === "multipart" && sessionId && partSize && totalParts) {
          const completedMap = new Map<number, string>(
            (tasksRef.current.find((t) => t.localId === localId)
              ?.completedParts ?? []
            ).map((p) => [p.PartNumber, p.ETag])
          );

          const partProgress = new Map<number, number>();
          for (const partNum of completedMap.keys()) {
            const start = (partNum - 1) * partSize;
            const end = Math.min(task.fileSize, start + partSize);
            partProgress.set(partNum, end - start);
          }

          const updateOverallMultipartProgress = () => {
            let sum = 0;
            for (const bytes of partProgress.values()) sum += bytes;
            const pct = Math.min(
              99,
              Math.round((sum / task.totalBytes) * 100)
            );
            updateTask(localId, (t) => ({
              ...t,
              uploadedBytes: sum,
              percentage: pct,
            }));
          };

          updateOverallMultipartProgress();

          const pendingParts: number[] = [];
          for (let p = 1; p <= totalParts; p++) {
            if (!completedMap.has(p)) pendingParts.push(p);
          }

          const uploadSinglePart = async (partNumber: number) => {
            const start = (partNumber - 1) * partSize;
            const end = Math.min(task.fileSize, start + partSize);
            const chunk = task.file.slice(start, end);

            let attempts = 0;
            while (attempts < 3) {
              if (tasksRef.current.find((t) => t.localId === localId)?.paused) {
                throw new Error("UPLOAD_ABORTED");
              }

              attempts += 1;
              try {
                const urlRes = await fetch("/api/uploads/part-url", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ sessionId, partNumber }),
                });
                const urlData = await urlRes.json();
                if (!urlRes.ok || !urlData.url) {
                  throw new Error(urlData.error || "Failed to get part URL.");
                }

                const { etag } = await putWithProgress(
                  urlData.url,
                  chunk,
                  null,
                  (loaded) => {
                    partProgress.set(partNumber, loaded);
                    updateOverallMultipartProgress();
                  },
                  (xhr) => registerXhr(localId, xhr)
                );

                partProgress.set(partNumber, end - start);
                completedMap.set(partNumber, etag);

                const completedArr = Array.from(completedMap.entries()).map(
                  ([PartNumber, ETag]) => ({ PartNumber, ETag })
                );

                updateTask(localId, (t) => ({
                  ...t,
                  completedParts: completedArr,
                }));

                // Persist progress to server for recovery
                let totalUploaded = 0;
                for (const b of partProgress.values()) totalUploaded += b;
                fetch("/api/uploads/progress", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    sessionId,
                    completedBytes: totalUploaded,
                    completedParts: completedArr,
                  }),
                }).catch(() => {});

                return;
              } catch (err) {
                if (
                  err instanceof Error &&
                  err.message === "UPLOAD_ABORTED"
                ) {
                  throw err;
                }
                if (attempts >= 3) throw err;
                await new Promise((r) => setTimeout(r, 800 * attempts));
              }
            }
          };

          // Concurrent part worker pool
          let cursor = 0;
          const workers = Array.from({
            length: Math.min(MAX_CONCURRENT_PARTS, pendingParts.length),
          }).map(async () => {
            while (cursor < pendingParts.length) {
              const idx = cursor++;
              const partNum = pendingParts[idx];
              await uploadSinglePart(partNum);
            }
          });

          await Promise.all(workers);

          finalParts = Array.from(completedMap.entries()).map(
            ([PartNumber, ETag]) => ({ PartNumber, ETag })
          );
        }

        // 4. Verify on server
        updateTask(localId, (t) => ({
          ...t,
          status: "verifying",
          percentage: 99,
        }));

        const completeRes = await fetch("/api/uploads/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            parts: finalParts,
            checksum,
            width: thumb.width,
            height: thumb.height,
            duration: thumb.duration,
          }),
        });

        const completeData = await completeRes.json();
        if (!completeRes.ok || !completeData.verified) {
          throw new Error(
            completeData.error || "Server integrity verification failed."
          );
        }

        updateTask(localId, (t) => ({
          ...t,
          status: "completed",
          uploadedBytes: t.totalBytes,
          percentage: 100,
        }));

        router.refresh();
      } catch (err) {
        if (err instanceof Error && err.message === "UPLOAD_ABORTED") {
          return;
        }
        const message =
          err instanceof Error ? err.message : "Upload failed unexpectedly.";
        updateTask(localId, (t) => ({
          ...t,
          status: "failed",
          error: message,
        }));
      } finally {
        runningCountRef.current = Math.max(0, runningCountRef.current - 1);
        activeXhrsRef.current.delete(localId);
      }
    },
    [registerXhr, router, updateTask]
  );

  // Queue scheduler
  useEffect(() => {
    if (runningCountRef.current >= MAX_CONCURRENT_FILES) return;
    const next = tasks.find((t) => t.status === "queued" && !t.paused);
    if (next) {
      queueMicrotask(() => {
        processTask(next.localId);
      });
    }
  }, [tasks, processTask]);

  // Network offline/online awareness
  useEffect(() => {
    const handleOffline = () => {
      toast({
        title: "Internet disconnected",
        description:
          "Active uploads may pause or fail. You can retry or resume once reconnected.",
        variant: "error",
      });
    };
    window.addEventListener("offline", handleOffline);
    return () => window.removeEventListener("offline", handleOffline);
  }, [toast]);

  const enqueueFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files);
    if (arr.length === 0) return;

    const newTasks: UploadTask[] = arr.map((file) => ({
      localId:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`,
      file,
      fileName: file.name,
      fileSize: file.size,
      fileType: file.type || "application/octet-stream",
      status: "queued",
      uploadedBytes: 0,
      totalBytes: file.size,
      percentage: 0,
      error: null,
      retryCount: 0,
      sessionId: null,
      mediaId: null,
      idempotencyKey:
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`,
      paused: false,
      completedParts: [],
    }));

    setTasks((prev) => [...prev, ...newTasks]);
  }, []);

  const pauseTask = useCallback(
    (localId: string) => {
      abortXhrsForTask(localId);
      updateTask(localId, (t) => ({
        ...t,
        paused: true,
        status: t.status === "uploading" || t.status === "preparing" ? "queued" : t.status,
      }));
    },
    [abortXhrsForTask, updateTask]
  );

  const resumeTask = useCallback(
    (localId: string) => {
      updateTask(localId, (t) => ({
        ...t,
        paused: false,
        status: "queued",
        error: null,
      }));
    },
    [updateTask]
  );

  const retryTask = useCallback(
    (localId: string, allowDuplicate = false) => {
      updateTask(localId, (t) => ({
        ...t,
        paused: false,
        status: "queued",
        error: null,
        isDuplicateWarning: false,
        retryCount: t.retryCount + 1,
      }));
      if (allowDuplicate) {
        setTimeout(() => {
          processTask(localId, true);
        }, 50);
      }
    },
    [processTask, updateTask]
  );

  const cancelTask = useCallback(
    async (localId: string) => {
      const task = tasksRef.current.find((t) => t.localId === localId);
      abortXhrsForTask(localId);
      updateTask(localId, (t) => ({
        ...t,
        status: "cancelled",
        paused: true,
      }));
      if (task?.sessionId) {
        await fetch("/api/uploads/abort", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: task.sessionId }),
        }).catch(() => {});
      }
    },
    [abortXhrsForTask, updateTask]
  );

  const clearCompleted = useCallback(() => {
    setTasks((prev) =>
      prev.filter((t) => t.status !== "completed" && t.status !== "cancelled")
    );
  }, []);

  const activeTasks = tasks.filter((t) => t.status !== "cancelled");
  const totalBytes = activeTasks.reduce((sum, t) => sum + t.totalBytes, 0);
  const uploadedBytes = activeTasks.reduce(
    (sum, t) => sum + (t.status === "completed" ? t.totalBytes : t.uploadedBytes),
    0
  );
  const overallPercentage =
    totalBytes > 0 ? Math.round((uploadedBytes / totalBytes) * 100) : 0;
  const isUploading = activeTasks.some(
    (t) =>
      (t.status === "queued" && !t.paused) ||
      t.status === "preparing" ||
      t.status === "uploading" ||
      t.status === "verifying"
  );
  const completedCount = activeTasks.filter(
    (t) => t.status === "completed"
  ).length;

  return (
    <UploadContext.Provider
      value={{
        tasks,
        isUploading,
        overallPercentage,
        completedCount,
        enqueueFiles,
        pauseTask,
        resumeTask,
        retryTask,
        cancelTask,
        clearCompleted,
      }}
    >
      {children}
    </UploadContext.Provider>
  );
}

export function useUploadManager() {
  const ctx = useContext(UploadContext);
  if (!ctx) {
    throw new Error("useUploadManager must be used within an UploadProvider");
  }
  return ctx;
}
