import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";

const schema = z.object({
  sessionId: z.string().uuid(),
  completedBytes: z.number().int().nonnegative(),
  completedParts: z
    .array(
      z.object({
        PartNumber: z.number().int().min(1),
        ETag: z.string().min(1),
      })
    )
    .optional(),
});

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

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid progress payload" }, { status: 400 });
  }

  const { sessionId, completedBytes, completedParts } = parsed.data;

  const { error } = await supabase
    .from("upload_sessions")
    .update({
      completed_bytes: completedBytes,
      status: "uploading",
      ...(completedParts ? { completed_parts: completedParts } : {}),
    })
    .eq("id", sessionId)
    .eq("user_id", user.id)
    .in("status", ["preparing", "uploading", "failed"]);

  if (error) {
    return NextResponse.json(
      { error: "Failed to save upload progress" },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
