"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const id = z.uuid();
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("save"), id: id.nullable(), subject: id, topic: z.string().trim().min(3).max(160),
    start: z.iso.datetime(), end: z.iso.datetime(), meeting: z.enum(["in_person","remote","either"]), style: z.enum(["quiet","discussion","either"]) }),
  z.object({ action: z.literal("close"), id }),
  z.object({ action: z.literal("send"), source: id, target: id }),
  z.object({ action: z.literal("respond"), id, accept: z.boolean() }),
]);
export async function partnerAction(input: unknown): Promise<{ success?: boolean; error?: string; id?: string; groupId?: string }> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: "invalid" };
  const s = await createClient();
  const { data: { user } } = await s.auth.getUser();
  if (!user) return { error: "forbidden" };
  const p = parsed.data;
  let result: { data: string | null; error: { message: string } | null };
  if (p.action === "save") {
    result = await s.rpc("save_study_request", {
      // Supabase's generated RPC types omit SQL argument nullability.
      p_id: p.id!, p_subject: p.subject, p_topic: p.topic, p_start: p.start, p_end: p.end,
      p_meeting: p.meeting, p_style: p.style,
    });
  } else if (p.action === "close") {
    const closed = await s.rpc("close_study_request", { p_id: p.id });
    result = { data: null, error: closed.error };
  } else if (p.action === "send") {
    result = await s.rpc("send_study_invitation", { p_source: p.source, p_request: p.target });
  } else {
    result = await s.rpc("respond_study_invitation", { p_id: p.id, p_accept: p.accept });
  }
  if (result.error) return { error: result.error.message.includes("already_invited") ? "duplicate"
    : result.error.message.includes("not_allowed") ? "forbidden" : "invalid" };
  revalidatePath("/[locale]/partners", "page");
  revalidatePath("/[locale]/groups", "page");
  revalidatePath("/[locale]/calendar", "page");
  return { success: true, id: p.action === "save" ? result.data ?? undefined : undefined,
    groupId: p.action === "respond" && p.accept ? result.data ?? undefined : undefined };
}
