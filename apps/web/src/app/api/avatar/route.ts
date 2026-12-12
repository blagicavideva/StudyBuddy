import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { detectFileType, MAX_FILE_BYTES, limitedFormData } from "@/lib/validation/files";
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "invalid" }, { status: 401 });
  try {
    const form = await limitedFormData(request);
    const file = form.get("file");
    if (!(file instanceof File) || !file.size)
      return Response.json({ error: "fileType" }, { status: 400 });
    if (file.size > MAX_FILE_BYTES) return Response.json({ error: "fileSize" }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detectFileType(bytes);
    if (!type || !type.mime.startsWith("image/") || type.mime !== file.type)
      return Response.json({ error: "fileType" }, { status: 400 });
    const path = `${user.id}/${randomUUID()}.${type.extension}`;
    const admin = createAdminClient();
    const { data: old } = await supabase
      .from("profiles")
      .select("avatar_path")
      .eq("id", user.id)
      .single();
    const { error } = await admin.storage
      .from("avatars")
      .upload(path, bytes, { contentType: type.mime });
    if (error) return Response.json({ error: "invalid" }, { status: 500 });
    const { error: updateError } = await supabase
      .from("profiles")
      .update({ avatar_path: path })
      .eq("id", user.id);
    if (updateError) {
      await admin.storage.from("avatars").remove([path]);
      return Response.json({ error: "invalid" }, { status: 500 });
    }
    const oldPath = old?.avatar_path;
    const oldParts = oldPath?.split("/") ?? [];
    if (
      oldPath &&
      oldParts.length === 2 &&
      oldParts[0] === user.id &&
      /^[0-9a-f-]{36}[.](png|jpg|webp)$/.test(oldParts[1])
    )
      await admin.storage.from("avatars").remove([oldPath]);
    return Response.json({ success: true });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error && error.message === "fileSize" ? "fileSize" : "fileType" },
      { status: 400 },
    );
  }
}
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401 });
  const { data: profile } = await supabase
    .from("profiles")
    .select("avatar_path")
    .eq("id", user.id)
    .single();
  if (!profile?.avatar_path) return new Response(null, { status: 404 });
  const { data, error } = await supabase.storage.from("avatars").download(profile.avatar_path);
  if (error || !data) return new Response(null, { status: 404 });
  return new Response(data, {
    headers: {
      "Content-Type": data.type,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
