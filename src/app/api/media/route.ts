import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";
import { attachMediaUrls } from "@/lib/media/queries";
import type { MediaRow } from "@/types/database";

export async function GET(request: Request) {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type"); // photo | video | document
  const favoritesOnly = searchParams.get("favorites") === "true";
  const q = searchParams.get("q")?.trim() || "";
  const albumId = searchParams.get("albumId");
  const dateFrom = searchParams.get("dateFrom");
  const dateTo = searchParams.get("dateTo");
  const minSize = Number(searchParams.get("minSize") || "0");
  const maxSize = Number(searchParams.get("maxSize") || "0");
  const sort = searchParams.get("sort") || "newest";
  const cursor = searchParams.get("cursor"); // offset-based or created_at cursor
  const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "36")));

  let filterMediaIds: string[] | null = null;

  if (favoritesOnly) {
    const { data: favRows } = await supabase
      .from("favorites")
      .select("media_id")
      .eq("user_id", user.id);
    filterMediaIds = (favRows ?? []).map((r) => r.media_id);
    if (filterMediaIds.length === 0) {
      return NextResponse.json({ items: [], nextCursor: null });
    }
  }

  if (albumId) {
    const { data: albumRows } = await supabase
      .from("album_media")
      .select("media_id")
      .eq("album_id", albumId)
      .eq("user_id", user.id);
    const albumMediaIds = (albumRows ?? []).map((r) => r.media_id);
    if (albumMediaIds.length === 0) {
      return NextResponse.json({ items: [], nextCursor: null });
    }
    filterMediaIds = filterMediaIds
      ? filterMediaIds.filter((id) => albumMediaIds.includes(id))
      : albumMediaIds;
    if (filterMediaIds.length === 0) {
      return NextResponse.json({ items: [], nextCursor: null });
    }
  }

  let query = supabase
    .from("media")
    .select("*")
    .eq("user_id", user.id)
    .eq("upload_status", "completed")
    .is("deleted_at", null);

  if (type && ["photo", "video", "document"].includes(type)) {
    query = query.eq("media_type", type);
  }

  if (filterMediaIds) {
    query = query.in("id", filterMediaIds);
  }

  if (q) {
    // Also match album names containing q
    const { data: matchingAlbums } = await supabase
      .from("albums")
      .select("id")
      .eq("user_id", user.id)
      .ilike("name", `%${q}%`);

    let albumMatchedIds: string[] = [];
    if (matchingAlbums && matchingAlbums.length > 0) {
      const { data: am } = await supabase
        .from("album_media")
        .select("media_id")
        .eq("user_id", user.id)
        .in(
          "album_id",
          matchingAlbums.map((a) => a.id)
        );
      albumMatchedIds = (am ?? []).map((r) => r.media_id);
    }

    if (albumMatchedIds.length > 0) {
      query = query.or(
        `original_filename.ilike.%${q}%,mime_type.ilike.%${q}%,id.in.(${albumMatchedIds.join(",")})`
      );
    } else {
      query = query.or(
        `original_filename.ilike.%${q}%,mime_type.ilike.%${q}%`
      );
    }
  }

  if (dateFrom) {
    query = query.gte("created_at", dateFrom);
  }
  if (dateTo) {
    query = query.lte("created_at", `${dateTo}T23:59:59.999Z`);
  }
  if (minSize > 0) {
    query = query.gte("file_size", minSize);
  }
  if (maxSize > 0) {
    query = query.lte("file_size", maxSize);
  }

  switch (sort) {
    case "oldest":
      query = query.order("created_at", { ascending: true });
      break;
    case "largest":
      query = query.order("file_size", { ascending: false });
      break;
    case "smallest":
      query = query.order("file_size", { ascending: true });
      break;
    case "name_asc":
      query = query.order("original_filename", { ascending: true });
      break;
    case "name_desc":
      query = query.order("original_filename", { ascending: false });
      break;
    case "newest":
    default:
      query = query.order("created_at", { ascending: false });
      break;
  }

  const offset = cursor ? Math.max(0, Number(cursor) || 0) : 0;
  query = query.range(offset, offset + limit);

  const { data: rows, error } = await query;

  if (error) {
    return NextResponse.json(
      { error: "Failed to load media library" },
      { status: 500 }
    );
  }

  const allRows = (rows ?? []) as MediaRow[];
  const hasMore = allRows.length > limit;
  const pageRows = hasMore ? allRows.slice(0, limit) : allRows;

  const { data: favs } = await supabase
    .from("favorites")
    .select("media_id")
    .eq("user_id", user.id)
    .in(
      "media_id",
      pageRows.map((r) => r.id)
    );

  const favoriteSet = new Set((favs ?? []).map((f) => f.media_id));
  const items = await attachMediaUrls(user.id, pageRows, favoriteSet);

  return NextResponse.json({
    items,
    nextCursor: hasMore ? String(offset + limit) : null,
  });
}
