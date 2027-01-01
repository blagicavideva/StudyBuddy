import { randomUUID } from "node:crypto";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { readMaterialTicket, stagingPath } from "@/lib/material-upload-ticket";
import { detectFileType, MAX_FILE_BYTES } from "@/lib/validation/files";
import { materialMetadataSchema } from "@/lib/validation/materials";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "forbidden" }, { status: 401 });
  // This endpoint receives only small JSON metadata.
  if (Number(request.headers.get("content-length")) > 8192)
    return Response.json({ error: "invalidInput" }, { status: 400 });
  const input = z.object({ ticket: z.string().max(1000), metadata: materialMetadataSchema })
    .safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: "invalidInput" }, { status: 400 });
  const ticket = readMaterialTicket(input.data.ticket), metadata = input.data.metadata;
  if (!ticket || ticket.user !== user.id || ticket.group !== metadata.groupId)
    return Response.json({ error: "forbidden" }, { status: 403 });
  const { data: group } = await supabase.from("groups").select("subject_id").eq("id", ticket.group).maybeSingle();
  if (!group) return Response.json({ error: "forbidden" }, { status: 403 });
  const storage = createAdminClient().storage.from("materials"), staging = stagingPath(ticket);
  const { data: file, error: downloadError } = await storage.download(staging);
  if (downloadError || !file) return Response.json({ error: "uploadFailed" }, { status: 400 });
  if (!file.size || file.size > MAX_FILE_BYTES) {
    await storage.remove([staging]);
    return Response.json({ error: "fileSize" }, { status: 400 });
  }
  const bytes = new Uint8Array(await file.arrayBuffer()), type = detectFileType(bytes);
  if (!type || type.mime !== file.type) {
    await storage.remove([staging]);
    return Response.json({ error: "fileType" }, { status: 400 });
  }
  // A fresh final path prevents a still-valid signed upload token from changing
  // the published file after validation.
  const path = `${ticket.group}/${ticket.id}/${randomUUID()}.${type.extension}`;
  const { error: uploadError } = await storage.upload(path, bytes, { contentType: type.mime });
  if (uploadError) return Response.json({ error: "uploadFailed" }, { status: 500 });
  const { error } = await supabase.from("materials").insert({
    id: ticket.id, group_id: ticket.group, subject_id: group.subject_id, author_id: user.id,
    title: metadata.title, topic: metadata.topic, study_year: metadata.studyYear,
    kind: type.mime === "application/pdf" ? "pdf" : "image", storage_path: path,
    mime_type: type.mime, size_bytes: file.size,
  });
  if (error) {
    await storage.remove([path]);
    return Response.json({ error: "forbidden" }, { status: 403 });
  }
  await storage.remove([staging]);
  return Response.json({ data: { id: ticket.id }, success: true }, { status: 201 });
}
