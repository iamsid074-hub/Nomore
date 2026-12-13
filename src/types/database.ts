export type MediaType = "photo" | "video" | "document";

export type UploadStatus =
  | "queued"
  | "preparing"
  | "uploading"
  | "verifying"
  | "completed"
  | "failed"
  | "cancelled";

export interface ProfileRow {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface MediaRow {
  id: string;
  user_id: string;
  original_filename: string;
  storage_key: string;
  thumbnail_key: string | null;
  mime_type: string;
  media_type: MediaType;
  file_size: number;
  checksum: string | null;
  width: number | null;
  height: number | null;
  duration: number | null;
  upload_status: UploadStatus;
  idempotency_key: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface MediaItem extends MediaRow {
  is_favorite: boolean;
  thumbnail_url: string | null;
  preview_url: string | null;
}

export interface AlbumRow {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  cover_media_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface AlbumWithMeta extends AlbumRow {
  item_count: number;
  cover_url: string | null;
}

export interface UploadSessionRow {
  id: string;
  user_id: string;
  media_id: string;
  multipart_upload_id: string | null;
  completed_parts: Array<{ PartNumber: number; ETag: string }>;
  status: UploadStatus;
  expected_size: number;
  completed_bytes: number;
  expires_at: string;
  created_at: string;
  updated_at: string;
}

export interface StorageUsageRow {
  user_id: string;
  used_bytes: number;
  quota_bytes: number;
  updated_at: string;
}

export interface DeletedMediaItem {
  id: string;
  user_id: string;
  media_id: string;
  deleted_at: string;
  expires_at: string;
  media: MediaItem;
}
