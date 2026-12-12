import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401 });
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response(null, { status: 404 });
  const { data: material } = await supabase
    .from("materials")
    .select("title,storage_path")
    .eq("id", id)
    .single();
  if (!material?.storage_path) return new Response(null, { status: 404 });
  const { data, error } = await supabase.storage.from("materials").download(material.storage_path);
  if (error || !data) return new Response(null, { status: 404 });
  const extension: Record<string, string> = {
    "application/pdf": "pdf",
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/webp": "webp",
  };
  if (!extension[data.type]) return new Response(null, { status: 415 });
  const name =
    material.title
      .replace(/[.](pdf|png|jpe?g|webp)$/i, "")
      .replace(/[^\p{L}\p{N}._ -]/gu, "_")
      .slice(0, 80) +
    "." +
    extension[data.type];
  const disposition =
    new URL(request.url).searchParams.get("download") === "1" ? "attachment" : "inline";
  return new Response(data, {
    headers: {
      "Content-Type": data.type,
      "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
