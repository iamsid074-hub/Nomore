import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { isOwnedObjectKey } from "@/lib/r2/client";
import { createSignedReadUrl, isStorageConfigured } from "@/lib/storage/provider";
import type { AlbumWithMeta } from "@/types/database";

const createSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
});

export async function GET() {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  const { data: albums, error } = await supabase
    .from("albums")
    .select("*")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: "Failed to load albums" },
      { status: 500 }
    );
  }

  const albumList = albums ?? [];
  if (albumList.length === 0) {
    return NextResponse.json({ albums: [] });
  }

  const albumIds = albumList.map((a) => a.id);
  const { data: links } = await supabase
    .from("album_media")
    .select("album_id, media_id, media:media_id(id, storage_key, thumbnail_key, media_type, deleted_at)")
    .eq("user_id", user.id)
    .in("album_id", albumIds);

  const countMap = new Map<string, number>();
  const firstMediaMap = new Map<
    string,
    { storage_key: string; thumbnail_key: string | null; media_type: string }
  >();

  for (const row of links ?? []) {
    const mediaRel = Array.isArray(row.media) ? row.media[0] : row.media;
    if (!mediaRel || mediaRel.deleted_at) continue;
    countMap.set(row.album_id, (countMap.get(row.album_id) ?? 0) + 1);
    if (!firstMediaMap.has(row.album_id)) {
      firstMediaMap.set(row.album_id, mediaRel);
    }
  }

  // Fetch explicit cover media if set
  const coverIds = albumList
    .map((a) => a.cover_media_id)
    .filter((id): id is string => Boolean(id));

  const coverMap = new Map<
    string,
    { storage_key: string; thumbnail_key: string | null; media_type: string }
  >();
  if (coverIds.length > 0) {
    const { data: covers } = await supabase
      .from("media")
      .select("id, storage_key, thumbnail_key, media_type")
      .eq("user_id", user.id)
      .is("deleted_at", null)
      .in("id", coverIds);

    for (const c of covers ?? []) {
      coverMap.set(c.id, c);
    }
  }

  const storageReady = isStorageConfigured();

  const enriched: AlbumWithMeta[] = await Promise.all(
    albumList.map(async (album) => {
      const coverMedia =
        (album.cover_media_id ? coverMap.get(album.cover_media_id) : null) ||
        firstMediaMap.get(album.id) ||
        null;

      let coverUrl: string | null = null;
      if (storageReady && coverMedia) {
        const key =
          coverMedia.thumbnail_key &&
          isOwnedObjectKey(user.id, coverMedia.thumbnail_key)
            ? coverMedia.thumbnail_key
            : coverMedia.media_type === "photo" &&
                isOwnedObjectKey(user.id, coverMedia.storage_key)
              ? coverMedia.storage_key
              : null;
        if (key) {
          coverUrl = await createSignedReadUrl({
            key,
            expiresInSeconds: 300,
          }).catch(() => null);
        }
      }

      return {
        ...album,
        item_count: countMap.get(album.id) ?? 0,
        cover_url: coverUrl,
      };
    })
  );

  return NextResponse.json({ albums: enriched });
}

export async function POST(request: Request) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Album name is required (1–120 characters)" },
      { status: 400 }
    );
  }

  const { data: album, error } = await supabase
    .from("albums")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      description: parsed.data.description || null,
    })
    .select("*")
    .single();

  if (error || !album) {
    return NextResponse.json(
      { error: "Failed to create album" },
      { status: 500 }
    );
  }

  return NextResponse.json({ album }, { status: 201 });
}
