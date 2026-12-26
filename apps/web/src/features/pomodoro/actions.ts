"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { databaseError, type ActionResult } from "@/lib/action-result";
import { sessionSchema, settingsSchema } from "./model";

export async function saveSession(input: unknown, expectedUserId: string): Promise<ActionResult> {
  const parsed = sessionSchema.safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user || user.id !== expectedUserId) return { error: "forbidden" };
  const value = parsed.data;
  const { error } = await client.rpc("save_pomodoro_session", {
    p_id: value.id,
    p_kind: value.kind,
    // Generated RPC types omit nullability; SQL requires null for break subjects.
    p_subject_id: value.subjectId!,
    p_started_at: new Date(value.startedAt).toISOString(),
    p_finished_at: new Date(value.finishedAt).toISOString(),
    p_target_seconds: value.targetSeconds,
    p_completed: value.completed,
    p_intervals: value.intervals,
  });
  if (error) return databaseError(error);
  revalidatePath("/[locale]/pomodoro", "page");
  return { success: true };
}

export async function saveSettings(input: unknown, expectedUserId: string): Promise<ActionResult> {
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { error: "invalidInput" };
  const client = await createClient();
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user || user.id !== expectedUserId) return { error: "forbidden" };
  const value = parsed.data;
  const { error } = await client.from("pomodoro_settings").upsert({
    user_id: user.id,
    focus_minutes: value.focusMinutes,
    short_break_minutes: value.shortBreakMinutes,
    long_break_minutes: value.longBreakMinutes,
    sound_enabled: value.soundEnabled,
    timezone: value.timeZone,
  });
  if (error) return databaseError(error);
  revalidatePath("/[locale]/pomodoro", "page");
  return { success: true };
}
