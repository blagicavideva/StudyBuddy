"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { defaultZone, inputInstant, validZone } from "./dates";

export type CalendarActionState = { error?: string; success?: boolean };
const fields = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  intent: z.enum(["save", "delete"]),
  title: z.string().trim().min(3).max(120),
  description: z.string().max(2000),
  location: z.string().max(200),
  start: z.string(),
  end: z.string(),
});
export async function changePersonalEvent(_previous: CalendarActionState, form: FormData): Promise<CalendarActionState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "forbidden" };
  const id = String(form.get("id") ?? "");
  if (form.get("intent") === "delete") {
    if (!z.uuid().safeParse(id).success) return { error: "invalid" };
    const { data, error } = await supabase.from("personal_calendar_events").delete()
      .eq("id", id).eq("user_id", user.id).select("id").maybeSingle();
    if (error || !data) return { error: "forbidden" };
  } else {
    const parsed = fields.safeParse(Object.fromEntries(form));
    if (!parsed.success) return { error: "invalid" };
    const { data: prefs } = await supabase.from("pomodoro_settings").select("timezone").eq("user_id", user.id).maybeSingle();
    const zone = validZone(prefs?.timezone ?? defaultZone);
    const start = inputInstant(parsed.data.start, zone), end = inputInstant(parsed.data.end, zone);
    if (!start || !end || end <= start || Date.parse(end) - Date.parse(start) > 366 * 86400000)
      return { error: "date" };
    const row = { title: parsed.data.title, description: parsed.data.description, location: parsed.data.location, starts_at: start, ends_at: end };
    if (id) {
      const { data, error } = await supabase.from("personal_calendar_events").update(row)
        .eq("id", id).eq("user_id", user.id).select("id").maybeSingle();
      if (error || !data) return { error: "forbidden" };
    } else {
      const { error } = await supabase.from("personal_calendar_events").insert({ ...row, user_id: user.id });
      if (error) return { error: "failed" };
    }
  }
  revalidatePath("/[locale]/calendar", "page");
  return { success: true };
}
