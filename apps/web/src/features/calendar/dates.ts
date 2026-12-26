const DAY = 86_400_000;
export const defaultZone = "Europe/Ljubljana";
const dateFormatters = new Map<string, Intl.DateTimeFormat>();
export function validZone(zone: string): string {
  try { new Intl.DateTimeFormat("en", { timeZone: zone }); return zone; }
  catch { return defaultZone; }
}
export function dateKey(value: number | Date, zone: string): string {
  let formatter = dateFormatters.get(zone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: validZone(zone), year: "numeric", month: "2-digit", day: "2-digit",
    });
    dateFormatters.set(zone, formatter);
  }
  const parts = formatter.formatToParts(value);
  const part = (type: string) => parts.find(p => p.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function validDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "1900-01-01" || value > "2100-12-31") return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}
export function addDays(date: string, n: number): string {
  return new Date(Date.parse(date + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
}
export function monday(date: string): string {
  const day = new Date(date + "T00:00:00Z").getUTCDay();
  return addDays(date, -((day + 6) % 7));
}
export type CalendarView = "day" | "week" | "month";
export function calendarRange(date: string, view: CalendarView) {
  const first = date.slice(0, 7) + "-01";
  const nextMonth = new Date(Date.UTC(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 1)).toISOString().slice(0, 10);
  const start = view === "day" ? date : view === "week" ? monday(date) : monday(first);
  const end = view === "day" ? addDays(start, 1) : view === "week" ? addDays(start, 7)
    : monday(nextMonth) === nextMonth ? nextMonth : addDays(monday(nextMonth), 7);
  const days: string[] = [];
  for (let d = start; d < end; d = addDays(d, 1)) days.push(d);
  return { start, end, days };
}
export function shiftDate(date: string, view: CalendarView, direction: number): string {
  if (view !== "month") return addDays(date, direction * (view === "week" ? 7 : 1));
  const d = new Date(date + "T00:00:00Z");
  const first = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + direction, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d.getUTCDate(), last));
  return first.toISOString().slice(0, 10);
}
// Find the first instant of a local date, including 23/25-hour DST days.
export function dayBoundary(date: string, zone: string): string {
  const center = Date.parse(date + "T00:00:00Z");
  let low = center - 2 * DAY, high = center + 2 * DAY;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (dateKey(mid, zone) < date) low = mid + 1;
    else high = mid;
  }
  return new Date(low).toISOString();
}
export function localInput(instant: string, zone: string): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: validZone(zone), year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(new Date(instant));
  const p = (type: string) => parts.find(x => x.type === type)!.value;
  return `${p("year")}-${p("month")}-${p("day")}T${p("hour")}:${p("minute")}`;
}
// Reject nonexistent local times. During the autumn overlap choose the earlier instant.
export function inputInstant(input: string, zone: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(input) || !validDate(input.slice(0, 10))) return null;
  const naive = Date.parse(input + ":00Z");
  if (!Number.isFinite(naive)) return null;
  const offsets = new Set<number>();
  for (const sample of [naive - DAY, naive, naive + DAY]) {
    const local = localInput(new Date(sample).toISOString(), zone);
    offsets.add(Date.parse(local + ":00Z") - sample);
  }
  const matches = [...offsets].map(offset => naive - offset)
    .filter(ms => localInput(new Date(ms).toISOString(), zone) === input).sort((a, b) => a - b);
  return matches.length ? new Date(matches[0]).toISOString() : null;
}
