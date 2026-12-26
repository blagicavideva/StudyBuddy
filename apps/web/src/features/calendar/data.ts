import { createClient } from "@/lib/supabase/server";
import { dateKey, dayBoundary } from "./dates";

export type CalendarItem = {
  id: string;
  kind: "personal" | "group" | "task" | "tutor";
  title: string;
  start: string;
  end: string | null;
  description: string;
  location: string;
  href?: string;
  completed?: boolean;
};
async function allRows<T>(fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await fetchPage(offset, offset + 999);
    if (error) throw new Error("Calendar data unavailable");
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}
export async function calendarItems(
  supabase: Awaited<ReturnType<typeof createClient>>, userId: string, startDay: string, endDay: string, zone: string, locale: string,
): Promise<CalendarItem[]> {
  const start = dayBoundary(startDay, zone), end = dayBoundary(endDay, zone);
  const memberships = await allRows((a, b) => supabase.from("group_members").select("group_id")
    .eq("user_id", userId).order("group_id").range(a, b));
  const ids = memberships.map(m => m.group_id);
  const [personal, events, tasks, groups, tutoring] = await Promise.all([
    allRows((a, b) => supabase.from("personal_calendar_events").select("*").eq("user_id", userId)
      .lt("starts_at", end).gt("ends_at", start).order("starts_at").order("id").range(a, b)),
    ids.length ? allRows((a, b) => supabase.from("group_events").select("id,group_id,title,description,starts_at,ends_at,location")
      .in("group_id", ids).lt("starts_at", end).or(`ends_at.gt.${start},and(ends_at.is.null,starts_at.gte.${start})`)
      .order("starts_at").order("id").range(a, b)) : Promise.resolve([]),
    ids.length ? allRows((a, b) => supabase.from("group_tasks").select("id,group_id,title,description,due_at,completed_at")
      .in("group_id", ids).gte("due_at", start).lt("due_at", end).order("due_at").order("id").range(a, b)) : Promise.resolve([]),
    ids.length ? allRows((a, b) => supabase.from("groups").select("id,name").in("id", ids).order("id").range(a, b)) : Promise.resolve([]),
    supabase.rpc("my_tutoring_requests"),
  ]);
  if (tutoring.error) throw new Error("Calendar data unavailable");
  const groupName = (id: string) => groups.find(g => g.id === id)?.name ?? "";
  const items: CalendarItem[] = [
    ...personal.map(e => ({ id: e.id, kind: "personal" as const, title: e.title, start: e.starts_at, end: e.ends_at, description: e.description, location: e.location })),
    ...events.map(e => ({ id: e.id, kind: "group" as const, title: e.title, start: e.starts_at, end: e.ends_at, description: e.description, location: e.location || groupName(e.group_id), href: `/groups/${e.group_id}` })),
    ...tasks.flatMap(t => t.due_at ? [{ id: t.id, kind: "task" as const, title: t.title, start: t.due_at, end: null, description: t.description, location: groupName(t.group_id), href: `/groups/${t.group_id}`, completed: !!t.completed_at }] : []),
    ...(tutoring.data ?? []).filter(t => t.status === "accepted" && Date.parse(t.proposed_at) >= Date.parse(start) && Date.parse(t.proposed_at) < Date.parse(end))
      .map(t => ({ id: t.id, kind: "tutor" as const, title: locale === "sl" ? t.subject_name_sl : t.subject_name_en,
        start: t.proposed_at, end: null, description: t.message, location: "", href: t.group_id ? `/groups/${t.group_id}` : "/tutors/requests" })),
  ];
  return items.sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || a.id.localeCompare(b.id));
}
export function indexItems(items: CalendarItem[], days: string[], zone: string) {
  const result = new Map(days.map(day => [day, [] as CalendarItem[]]));
  for (const item of items) {
    const first = dateKey(new Date(item.start), zone);
    const last = dateKey(new Date(item.end ? Date.parse(item.end) - 1 : item.start), zone);
    for (const day of days) if (first <= day && last >= day) result.get(day)!.push(item);
  }
  return result;
}
