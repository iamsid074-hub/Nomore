import { getR2Env, getSupabasePublicEnv } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";
import {
  createPresignedGetUrl,
  createPresignedPutUrl,
  deleteR2Object,
  deleteR2Objects,
  getR2ObjectHeaderBytes,
  headR2Object,
} from "@/lib/r2/client";

const SUPABASE_BUCKET = "nomore-vault";

export type StorageBackend = "r2" | "supabase";

export function getStorageBackend(): StorageBackend | null {
  if (getR2Env().isConfigured) {
    return "r2";
  }
  if (
    getSupabasePublicEnv().isConfigured &&
    Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)
  ) {
    return "supabase";
  }
  return null;
}

export function isStorageConfigured(): boolean {
  return getStorageBackend() !== null;
}

export async function createSignedUploadTarget(params: {
  key: string;
  contentType: string;
  contentLength: number;
  expiresInSeconds?: number;
}): Promise<string> {
  const backend = getStorageBackend();
  if (backend === "r2") {
    return createPresignedPutUrl(params);
  }
  if (backend === "supabase") {
    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from(SUPABASE_BUCKET)
      .createSignedUploadUrl(params.key, { upsert: true });
    if (error || !data?.signedUrl) {
      throw new Error(
        error?.message || "Failed to create Supabase signed upload URL."
      );
    }
    return data.signedUrl;
  }
  throw new Error("No cloud storage backend is configured.");
}

export async function createSignedReadUrl(params: {
  key: string;
  expiresInSeconds?: number;
  downloadFilename?: string;
}): Promise<string> {
  const backend = getStorageBackend();
  if (backend === "r2") {
    return createPresignedGetUrl(params);
  }
  if (backend === "supabase") {
    const admin = createAdminClient();
    const { data, error } = await admin.storage
      .from(SUPABASE_BUCKET)
      .createSignedUrl(params.key, params.expiresInSeconds ?? 300, {
        ...(params.downloadFilename
          ? { download: params.downloadFilename }
          : {}),
      });
    if (error || !data?.signedUrl) {
      throw new Error(
        error?.message || "Failed to create Supabase signed read URL."
      );
    }
    return data.signedUrl;
  }
  throw new Error("No cloud storage backend is configured.");
}

export async function headStorageObject(key: string): Promise<{
  exists: boolean;
  contentLength: number;
}> {
  const backend = getStorageBackend();
  if (backend === "r2") {
    return headR2Object(key);
  }
  if (backend === "supabase") {
    const admin = createAdminClient();
    const lastSlash = key.lastIndexOf("/");
    const folder = lastSlash >= 0 ? key.slice(0, lastSlash) : "";
    const filename = lastSlash >= 0 ? key.slice(lastSlash + 1) : key;
    const { data, error } = await admin.storage
      .from(SUPABASE_BUCKET)
      .list(folder, { search: filename, limit: 10 });
    if (error || !data) {
      return { exists: false, contentLength: 0 };
    }
    const match = data.find((f) => f.name === filename);
    if (!match) {
      return { exists: false, contentLength: 0 };
    }
    const size =
      typeof match.metadata?.size === "number" ? match.metadata.size : 0;
    return { exists: true, contentLength: size };
  }
  return { exists: false, contentLength: 0 };
}

export async function getStorageObjectHeaderBytes(
  key: string,
  byteCount = 32
): Promise<Uint8Array> {
  const backend = getStorageBackend();
  if (backend === "r2") {
    return getR2ObjectHeaderBytes(key, byteCount);
  }
  if (backend === "supabase") {
    const signedUrl = await createSignedReadUrl({
      key,
      expiresInSeconds: 60,
    });
    const res = await fetch(signedUrl, {
      headers: { Range: `bytes=0-${byteCount - 1}` },
    });
    if (!res.ok) {
      return new Uint8Array(0);
    }
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf.slice(0, byteCount));
  }
  return new Uint8Array(0);
}

export async function deleteStorageObject(key: string): Promise<void> {
  const backend = getStorageBackend();
  if (backend === "r2") {
    await deleteR2Object(key);
    return;
  }
  if (backend === "supabase") {
    const admin = createAdminClient();
    await admin.storage.from(SUPABASE_BUCKET).remove([key]);
  }
}

export async function deleteStorageObjects(keys: string[]): Promise<void> {
  const uniqueKeys = Array.from(new Set(keys.filter(Boolean)));
  if (uniqueKeys.length === 0) return;

  const backend = getStorageBackend();
  if (backend === "r2") {
    await deleteR2Objects(uniqueKeys);
    return;
  }
  if (backend === "supabase") {
    const admin = createAdminClient();
    for (let i = 0; i < uniqueKeys.length; i += 100) {
      await admin.storage
        .from(SUPABASE_BUCKET)
        .remove(uniqueKeys.slice(i, i + 100));
    }
  }
}
