import { describe, expect, it } from "vitest";
import {
  resolveMediaTypeSpec,
  sanitizeFilename,
  validateFileSignature,
} from "@/lib/media/validation";
import { buildUserObjectKey, isOwnedObjectKey } from "@/lib/r2/client";
import { checkRateLimit } from "@/lib/rate-limit";
import { formatBytes, formatDuration } from "@/lib/utils";

describe("Media signature & type validation", () => {
  it("validates JPEG magic bytes and rejects spoofed JPEG", () => {
    const validJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]);
    const spoofedJpeg = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
    expect(validateFileSignature(validJpeg, "image/jpeg")).toBe(true);
    expect(validateFileSignature(spoofedJpeg, "image/jpeg")).toBe(false);
  });

  it("validates PNG, GIF, WebP, MP4, WebM, and PDF magic bytes", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const gif = new TextEncoder().encode("GIF89a...");
    const webp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const mp4 = new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70]);
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0x9f]);
    const pdf = new TextEncoder().encode("%PDF-1.7");

    expect(validateFileSignature(png, "image/png")).toBe(true);
    expect(validateFileSignature(gif, "image/gif")).toBe(true);
    expect(validateFileSignature(webp, "image/webp")).toBe(true);
    expect(validateFileSignature(mp4, "video/mp4")).toBe(true);
    expect(validateFileSignature(webm, "video/webm")).toBe(true);
    expect(validateFileSignature(pdf, "application/pdf")).toBe(true);
  });

  it("resolves HEIC/MOV when browser reports application/octet-stream", () => {
    expect(
      resolveMediaTypeSpec("application/octet-stream", "IMG_001.HEIC")?.mime
    ).toBe("image/heic");
    expect(
      resolveMediaTypeSpec("application/octet-stream", "CLIP.MOV")?.mime
    ).toBe("video/quicktime");
    expect(resolveMediaTypeSpec("application/x-msdownload", "evil.exe")).toBeNull();
  });

  it("sanitizes dangerous filenames", () => {
    expect(sanitizeFilename("../../etc/passwd")).toBe("passwd");
    expect(sanitizeFilename("my photo <script>.jpg")).toBe("my photo _script_.jpg");
  });
});

describe("R2 object key isolation", () => {
  it("scopes keys strictly to userId and blocks cross-user or traversal keys", () => {
    const key = buildUserObjectKey("user-a", "media-1", "jpg", "original");
    expect(key).toBe("users/user-a/original/media-1.jpg");
    expect(isOwnedObjectKey("user-a", key)).toBe(true);
    expect(isOwnedObjectKey("user-b", key)).toBe(false);
    expect(
      isOwnedObjectKey("user-a", "users/user-a/../user-b/original/media-1.jpg")
    ).toBe(false);
  });
});

describe("Rate limiter & formatters", () => {
  it("enforces rate limit window", () => {
    const k = `test-${Date.now()}`;
    expect(checkRateLimit(k, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(k, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(k, 2, 10_000).allowed).toBe(false);
  });

  it("formats bytes and durations accurately", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(1024 * 1024)).toBe("1.0 MB");
    expect(formatDuration(65)).toBe("1:05");
    expect(formatDuration(3661)).toBe("1:01:01");
  });
});
