import type { MediaType } from "@/types/database";

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 * 1024; // 5 GB
export const MULTIPART_THRESHOLD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MULTIPART_CHUNK_SIZE_BYTES = 8 * 1024 * 1024; // 8 MB (>= 5 MB S3 minimum)
export const MAX_THUMBNAIL_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export interface AllowedTypeSpec {
  mime: string;
  extensions: string[];
  mediaType: MediaType;
}

export const ALLOWED_MEDIA_TYPES: AllowedTypeSpec[] = [
  { mime: "image/jpeg", extensions: ["jpg", "jpeg"], mediaType: "photo" },
  { mime: "image/png", extensions: ["png"], mediaType: "photo" },
  { mime: "image/webp", extensions: ["webp"], mediaType: "photo" },
  { mime: "image/gif", extensions: ["gif"], mediaType: "photo" },
  { mime: "image/heic", extensions: ["heic"], mediaType: "photo" },
  { mime: "image/heif", extensions: ["heif"], mediaType: "photo" },
  { mime: "video/mp4", extensions: ["mp4"], mediaType: "video" },
  { mime: "video/quicktime", extensions: ["mov"], mediaType: "video" },
  { mime: "video/webm", extensions: ["webm"], mediaType: "video" },
  { mime: "application/pdf", extensions: ["pdf"], mediaType: "document" },
];

const MIME_MAP = new Map(ALLOWED_MEDIA_TYPES.map((t) => [t.mime, t]));

export function getExtension(filename: string): string {
  const parts = filename.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

export function resolveMediaTypeSpec(
  mimeType: string,
  filename: string
): AllowedTypeSpec | null {
  const normalizedMime = mimeType.toLowerCase().trim();
  const byMime = MIME_MAP.get(normalizedMime);
  if (byMime) return byMime;

  // Some browsers (e.g. Windows/Android) report empty or octet-stream for HEIC/MOV
  const ext = getExtension(filename);
  if (
    !normalizedMime ||
    normalizedMime === "application/octet-stream"
  ) {
    return (
      ALLOWED_MEDIA_TYPES.find((spec) => spec.extensions.includes(ext)) ?? null
    );
  }
  return null;
}

export function sanitizeFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() || "file";
  const cleaned = base.replace(/[^\w.\-() ]+/g, "_").trim();
  return cleaned.slice(0, 180) || "file";
}

function asciiAt(bytes: Uint8Array, offset: number, length: number): string {
  if (bytes.length < offset + length) return "";
  let out = "";
  for (let i = 0; i < length; i++) {
    out += String.fromCharCode(bytes[offset + i]);
  }
  return out;
}

/**
 * Validates magic bytes of a file header against the expected MIME type.
 * Prevents spoofed extensions or MIME types from bypassing upload validation.
 */
export function validateFileSignature(
  bytes: Uint8Array,
  expectedMime: string
): boolean {
  if (bytes.length < 4) return false;
  const mime = expectedMime.toLowerCase();

  switch (mime) {
    case "image/jpeg":
      return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;

    case "image/png":
      return (
        bytes.length >= 8 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47 &&
        bytes[4] === 0x0d &&
        bytes[5] === 0x0a &&
        bytes[6] === 0x1a &&
        bytes[7] === 0x0a
      );

    case "image/gif": {
      const sig = asciiAt(bytes, 0, 6);
      return sig === "GIF87a" || sig === "GIF89a";
    }

    case "image/webp":
      return (
        bytes.length >= 12 &&
        asciiAt(bytes, 0, 4) === "RIFF" &&
        asciiAt(bytes, 8, 4) === "WEBP"
      );

    case "image/heic":
    case "image/heif": {
      if (bytes.length < 12) return false;
      const box = asciiAt(bytes, 4, 4);
      const brand = asciiAt(bytes, 8, 4);
      return (
        box === "ftyp" &&
        ["heic", "heix", "hevc", "hevx", "mif1", "msf1", "heif"].includes(brand)
      );
    }

    case "video/mp4":
    case "video/quicktime": {
      if (bytes.length < 8) return false;
      return asciiAt(bytes, 4, 4) === "ftyp";
    }

    case "video/webm":
      return (
        bytes[0] === 0x1a &&
        bytes[1] === 0x45 &&
        bytes[2] === 0xdf &&
        bytes[3] === 0xa3
      );

    case "application/pdf":
      return asciiAt(bytes, 0, 5) === "%PDF-";

    default:
      return false;
  }
}
