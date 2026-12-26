"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const id = z.uuid();
const question = z.object({ title: z.string().trim().min(3).max(160), body: z.string().trim().min(3).max(10000), tags: z.array(z.string().trim().min(1).max(40)).max(5) });
const body = z.string().trim().min(3).max(10000);
const schemas = {
  poll_create: z.object({ question: z.string().trim().min(3).max(200), kind: z.enum(["text", "schedule"]), multiple: z.boolean(),
    closes_at: z.iso.datetime(), options: z.array(z.object({ label: z.string().trim().min(1).max(160),
      start: z.iso.datetime().optional(), end: z.iso.datetime().optional(), location: z.string().max(200).optional() })).min(2).max(10) }),
  poll_vote: z.object({ id, options: z.array(id).max(10) }),
  poll_event: z.object({ id, option: id }),
  question_create: question,
  question_edit: question.extend({ question: id }),
  question_delete: z.object({ question: id }),
  answer_create: z.object({ question: id, body }),
  answer_edit: z.object({ question: id, answer: id, body }),
  answer_delete: z.object({ question: id, answer: id }),
  accept: z.object({ question: id, answer: id }),
  question_vote: z.object({ question: id, value: z.enum(["-1", "0", "1"]).transform(Number) }),
  answer_vote: z.object({ question: id, answer: id, value: z.enum(["-1", "0", "1"]).transform(Number) }),
};
export async function discussionAction(groupId: string, action: keyof typeof schemas, input: unknown): Promise<{ error?: string; success?: boolean }> {
  if (!id.safeParse(groupId).success || !Object.hasOwn(schemas, action)) return { error: "invalid" };
  // Vote values are serialized as strings by the controls.
  const parsed = schemas[action].safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "forbidden" };
  const { error } = await supabase.rpc("group_discussion_action", {
    p_group_id: groupId, p_action: action, p_data: parsed.data,
  });
  if (error) return { error: error.message.includes("not_allowed") ? "forbidden" : error.message.includes("poll_closed") ? "closed" : "invalid" };
  revalidatePath("/[locale]/groups/[id]/discussion", "page");
  revalidatePath("/[locale]/calendar", "page");
  revalidatePath("/[locale]/dashboard", "page");
  return { success: true };
}
