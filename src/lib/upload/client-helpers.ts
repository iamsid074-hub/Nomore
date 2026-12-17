"use client";

import {
  MAX_FILE_SIZE_BYTES,
  resolveMediaTypeSpec,
  validateFileSignature,
} from "@/lib/media/validation";
import type { MediaType } from "@/types/database";

export interface ClientFileValidation {
  valid: boolean;
  error?: string;
  mimeType?: string;
  mediaType?: MediaType;
}

export async function validateClientFile(
  file: File
): Promise<ClientFileValidation> {
  if (file.size <= 0) {
    return { valid: false, error: "File is empty." };
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: "File exceeds the 5 GB maximum single-file limit.",
    };
  }

  const spec = resolveMediaTypeSpec(file.type, file.name);
  if (!spec) {
    return {
      valid: false,
      error:
        "Unsupported file type. Supported: JPG, PNG, WebP, GIF, HEIC, HEIF, MP4, MOV, WebM, PDF.",
    };
  }

  try {
    const headerBuffer = await file.slice(0, 32).arrayBuffer();
    const headerBytes = new Uint8Array(headerBuffer);
    if (!validateFileSignature(headerBytes, spec.mime)) {
      return {
        valid: false,
        error: "File signature does not match its file type.",
      };
    }
  } catch {
    return { valid: false, error: "Unable to read file header." };
  }

  return {
    valid: true,
    mimeType: spec.mime,
    mediaType: spec.mediaType,
  };
}

export async function computeFileChecksum(file: File): Promise<string | undefined> {
  if (typeof crypto === "undefined" || !crypto.subtle) {
    return undefined;
  }

  try {
    // Full SHA-256 for files up to 400 MB; for larger videos, hash head+tail+size
    // so mobile browsers do not run out of memory.
    const FOUR_HUNDRED_MB = 400 * 1024 * 1024;
    let buffer: ArrayBuffer;

    if (file.size <= FOUR_HUNDRED_MB) {
      buffer = await file.arrayBuffer();
    } else {
      const sliceSize = 8 * 1024 * 1024;
      const head = await file.slice(0, sliceSize).arrayBuffer();
      const tail = await file
        .slice(Math.max(0, file.size - sliceSize), file.size)
        .arrayBuffer();
      const sizeBytes = new TextEncoder().encode(String(file.size));
      const combined = new Uint8Array(
        head.byteLength + tail.byteLength + sizeBytes.byteLength
      );
      combined.set(new Uint8Array(head), 0);
      combined.set(new Uint8Array(tail), head.byteLength);
      combined.set(sizeBytes, head.byteLength + tail.byteLength);
      buffer = combined.buffer;
    }

    const digest = await crypto.subtle.digest("SHA-256", buffer);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  } catch {
    return undefined;
  }
}

export interface GeneratedThumbnail {
  blob: Blob | null;
  mime?: "image/webp" | "image/jpeg";
  width?: number;
  height?: number;
  duration?: number;
}

async function canvasToBlob(
  canvas: HTMLCanvasElement
): Promise<{ blob: Blob | null; mime: "image/webp" | "image/jpeg" }> {
  const webp = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/webp", 0.72)
  );
  if (webp && webp.size > 0) {
    return { blob: webp, mime: "image/webp" };
  }
  const jpeg = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/jpeg", 0.72)
  );
  return { blob: jpeg, mime: "image/jpeg" };
}

export async function generateMediaThumbnail(
  file: File,
  mediaType: MediaType
): Promise<GeneratedThumbnail> {
  if (typeof document === "undefined") return { blob: null };

  const timeoutMs = mediaType === "video" ? 6000 : 3000;
  const timeoutPromise = new Promise<GeneratedThumbnail>((resolve) =>
    setTimeout(() => resolve({ blob: null }), timeoutMs)
  );

  return Promise.race([
    generateMediaThumbnailInner(file, mediaType),
    timeoutPromise,
  ]);
}

async function generateMediaThumbnailInner(
  file: File,
  mediaType: MediaType
): Promise<GeneratedThumbnail> {

  if (mediaType === "photo") {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = async () => {
        try {
          const maxDim = 360;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve({ blob: null, width: img.width, height: img.height });
            return;
          }
          ctx.drawImage(img, 0, 0, w, h);
          const { blob, mime } = await canvasToBlob(canvas);
          resolve({
            blob: blob && blob.size < file.size ? blob : null,
            mime,
            width: img.width,
            height: img.height,
          });
        } catch {
          resolve({ blob: null });
        } finally {
          URL.revokeObjectURL(url);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve({ blob: null });
      };
      img.src = url;
    });
  }

  if (mediaType === "video") {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const video = document.createElement("video");
      video.preload = "auto";
      video.muted = true;
      video.playsInline = true;

      const cleanup = () => {
        URL.revokeObjectURL(url);
      };

      video.onloadedmetadata = () => {
        const dur =
          video.duration && Number.isFinite(video.duration)
            ? video.duration
            : 1;
        video.currentTime = Math.max(0.1, Math.min(1, dur * 0.1));
      };

      video.onseeked = async () => {
        try {
          const vw = video.videoWidth || 480;
          const vh = video.videoHeight || 270;
          const maxDim = 480;
          const scale = Math.min(1, maxDim / Math.max(vw, vh));
          const w = Math.max(1, Math.round(vw * scale));
          const h = Math.max(1, Math.round(vh * scale));
          const canvas = document.createElement("canvas");
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext("2d");
          if (!ctx) {
            resolve({
              blob: null,
              width: vw,
              height: vh,
              duration: Number.isFinite(video.duration)
                ? Number(video.duration.toFixed(2))
                : undefined,
            });
            return;
          }
          ctx.drawImage(video, 0, 0, w, h);
          const { blob, mime } = await canvasToBlob(canvas);
          resolve({
            blob,
            mime,
            width: vw,
            height: vh,
            duration: Number.isFinite(video.duration)
              ? Number(video.duration.toFixed(2))
              : undefined,
          });
        } catch {
          resolve({ blob: null });
        } finally {
          cleanup();
        }
      };

      video.onerror = () => {
        cleanup();
        resolve({ blob: null });
      };

      video.src = url;
    });
  }

  return { blob: null };
}
