"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { textMaterialSchema, personalNoteSchema } from "@/lib/validation/materials";
import type { ActionResult } from "@/lib/action-result";
export async function createTextMaterial(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = textMaterialSchema.safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "forbidden" };
  const p = parsed.data;
  const { data: group } = await supabase
    .from("groups")
    .select("subject_id")
    .eq("id", p.groupId)
    .single();
  if (!group) return { error: "forbidden" };
  const { data, error } = await supabase
    .from("materials")
    .insert({
      group_id: p.groupId,
      subject_id: group.subject_id,
      author_id: user.id,
      title: p.title,
      kind: p.kind,
      content: p.kind === "note" ? p.content : "",
      resource_url: p.kind === "link" ? new URL(p.resourceUrl).toString() : null,
      topic: p.topic,
      study_year: p.studyYear,
    })
    .select("id")
    .single();
  if (error || !data) return { error: "failed" };
  revalidatePath("/", "layout");
  return { data, success: true };
}
export async function bookmarkMaterial(input: unknown): Promise<ActionResult> {
  const parsed = z.object({ id: z.uuid(), save: z.boolean() }).safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "forbidden" };
  const p = parsed.data;
  const { error } = p.save
    ? await supabase
        .from("saved_materials")
        .upsert(
          { user_id: user.id, material_id: p.id },
          { onConflict: "user_id,material_id", ignoreDuplicates: true },
        )
    : await supabase
        .from("saved_materials")
        .delete()
        .eq("user_id", user.id)
        .eq("material_id", p.id);
  if (error) return { error: "forbidden" };
  revalidatePath("/", "layout");
  return { success: true };
}
export async function deleteMaterial(input: unknown): Promise<ActionResult> {
  const parsed = z.uuid().safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "forbidden" };
  const { data, error } = await supabase
    .from("materials")
    .delete()
    .eq("id", parsed.data)
    .select("id,group_id,storage_path")
    .single();
  if (error || !data) return { error: "forbidden" };
  if (data.storage_path?.startsWith(`${data.group_id}/${data.id}/`))
    await createAdminClient().storage.from("materials").remove([data.storage_path]);
  revalidatePath("/", "layout");
  return { success: true };
}
export async function savePersonalNote(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = personalNoteSchema.safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "forbidden" };
  const p = parsed.data;
  const values = { title: p.title, content: p.content, subject_id: p.subjectId };
  const { data, error } = p.id
    ? await supabase
        .from("personal_notes")
        .update(values)
        .eq("id", p.id)
        .eq("user_id", user.id)
        .select("id")
        .single()
    : await supabase
        .from("personal_notes")
        .insert({ ...values, user_id: user.id })
        .select("id")
        .single();
  if (error || !data) return { error: "forbidden" };
  revalidatePath("/", "layout");
  return { data, success: true };
}
export async function deletePersonalNote(input: unknown): Promise<ActionResult> {
  const parsed = z.uuid().safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "forbidden" };
  const { data, error } = await supabase
    .from("personal_notes")
    .delete()
    .eq("id", parsed.data)
    .eq("user_id", user.id)
    .select("id")
    .single();
  if (error || !data) return { error: "forbidden" };
  revalidatePath("/", "layout");
  return { success: true };
}
