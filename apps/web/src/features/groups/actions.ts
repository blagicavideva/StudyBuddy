"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { groupSchema, groupSettingsSchema, joinSchema } from "@/lib/validation/groups";
import { databaseError, type ActionResult } from "@/lib/action-result";

export async function createGroup(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = groupSchema.safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const p = parsed.data;
  const { data, error } = await supabase.rpc("create_study_group", {
    p_name: p.name,
    p_subject_id: p.subjectId,
    p_description: p.description,
    p_visibility: "private",
    p_meeting_mode: p.meetingMode,
    p_study_style: p.studyStyle,
  });
  if (error || !data) return databaseError(error);
  revalidatePath("/", "layout");
  return { data: { id: data }, success: true };
}
export async function joinGroup(input: unknown): Promise<ActionResult<{ id: string }>> {
  const parsed = joinSchema.safeParse(input);
  if (!parsed.success) return { error: "invalidInvite" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("join_study_group", {
    p_code: parsed.data.code,
  });
  if (error || !data) return databaseError(error);
  revalidatePath("/", "layout");
  return { data: { id: data }, success: true };
}
export async function createInvite(
  input: unknown,
): Promise<ActionResult<{ inviteId: string; code: string; expiresAt: string }>> {
  const parsed = z.uuid().safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("create_group_invite", { p_group_id: parsed.data });
  if (error || !data?.[0]) return databaseError(error);
  return {
    data: { inviteId: data[0].invite_id, code: data[0].code, expiresAt: data[0].expires_at },
    success: true,
  };
}
export async function revokeInvite(input: unknown): Promise<ActionResult> {
  const parsed = z.uuid().safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("revoke_group_invite", { p_invite_id: parsed.data });
  if (error) return databaseError(error);
  revalidatePath("/", "layout");
  return { success: true };
}
export async function leaveGroup(input: unknown): Promise<ActionResult> {
  const parsed = z.uuid().safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const { error } = await supabase.rpc("leave_study_group", { p_group_id: parsed.data });
  if (error) return databaseError(error);
  revalidatePath("/", "layout");
  return { success: true };
}
export async function manageMember(input: unknown): Promise<ActionResult> {
  const parsed = z
    .object({
      groupId: z.uuid(),
      userId: z.uuid(),
      action: z.enum(["remove", "admin", "member", "transfer"]),
    })
    .safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const p = parsed.data;
  const { error } =
    p.action === "transfer"
      ? await supabase.rpc("transfer_group", { p_group_id: p.groupId, p_user_id: p.userId })
      : await supabase.rpc("manage_group_member", {
          p_group_id: p.groupId,
          p_user_id: p.userId,
          p_action: p.action,
        });
  if (error) return databaseError(error);
  revalidatePath("/", "layout");
  return { success: true };
}
export async function updateGroup(input: unknown): Promise<ActionResult> {
  const parsed = groupSettingsSchema.safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const supabase = await createClient();
  const p = parsed.data;
  const { error } = await supabase.rpc("update_study_group", {
    p_group_id: p.groupId,
    p_name: p.name,
    p_description: p.description,
    p_visibility: "private",
    p_members_can_manage_events: p.membersCanManageEvents,
    p_meeting_mode: p.meetingMode,
    p_study_style: p.studyStyle,
  });
  if (error) return databaseError(error);
  revalidatePath("/", "layout");
  return { success: true };
}
