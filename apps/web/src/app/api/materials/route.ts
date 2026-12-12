import { randomUUID } from "node:crypto";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { detectFileType, limitedFormData, MAX_FILE_BYTES } from "@/lib/validation/files";
import { materialMetadataSchema } from "@/lib/validation/materials";
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "forbidden" }, { status: 401 });
  try {
    const form = await limitedFormData(request);
    const parsed = materialMetadataSchema.safeParse({
      groupId: form.get("groupId"),
      title: form.get("title"),
      topic: form.get("topic") ?? "",
      studyYear: form.get("studyYear") ? Number(form.get("studyYear")) : null,
    });
    if (!parsed.success) return Response.json({ error: "invalidInput" }, { status: 400 });
    const file = form.get("file");
    if (!(file instanceof File) || !file.size)
      return Response.json({ error: "fileType" }, { status: 400 });
    if (file.size > MAX_FILE_BYTES) return Response.json({ error: "fileSize" }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer());
    const type = detectFileType(bytes);
    if (!type || type.mime !== file.type)
      return Response.json({ error: "fileType" }, { status: 400 });
    const p = parsed.data;
    const { data: group } = await supabase
      .from("groups")
      .select("subject_id")
      .eq("id", p.groupId)
      .single();
    if (!group) return Response.json({ error: "forbidden" }, { status: 403 });
    const id = randomUUID(),
      path = `${p.groupId}/${id}/${randomUUID()}.${type.extension}`;
    const admin = createAdminClient();
    const { error: uploadError } = await admin.storage
      .from("materials")
      .upload(path, bytes, { contentType: type.mime });
    if (uploadError) return Response.json({ error: "uploadFailed" }, { status: 500 });
    const { error } = await supabase.from("materials").insert({
      id,
      group_id: p.groupId,
      subject_id: group.subject_id,
      author_id: user.id,
      title: p.title,
      topic: p.topic,
      study_year: p.studyYear,
      kind: type.mime === "application/pdf" ? "pdf" : "image",
      storage_path: path,
      mime_type: type.mime,
      size_bytes: file.size,
    });
    if (error) {
      await admin.storage.from("materials").remove([path]);
      return Response.json({ error: "forbidden" }, { status: 403 });
    }
    return Response.json({ data: { id }, success: true }, { status: 201 });
  } catch (error) {
    return Response.json(
      {
        error: error instanceof Error && error.message === "fileSize" ? "fileSize" : "invalidInput",
      },
      { status: 400 },
    );
  }
}
