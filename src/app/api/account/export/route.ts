import { NextResponse } from "next/server";
import { requireApiUser } from "@/lib/auth";

export async function GET() {
  const auth = await requireApiUser();
  if ("error" in auth) return auth.error;
  const { user, supabase } = auth;

  const [profileRes, mediaRes, albumsRes, favsRes, usageRes] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("media").select("*").eq("user_id", user.id),
    supabase.from("albums").select("*").eq("user_id", user.id),
    supabase.from("favorites").select("*").eq("user_id", user.id),
    supabase.from("storage_usage").select("*").eq("user_id", user.id).maybeSingle(),
  ]);

  const exportPayload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      profile: profileRes.data ?? null,
    },
    storageUsage: usageRes.data ?? null,
    media: mediaRes.data ?? [],
    albums: albumsRes.data ?? [],
    favorites: favsRes.data ?? [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": 'attachment; filename="nomore-vault-export.json"',
    },
  });
}
