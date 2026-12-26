import { getNow, getTranslations } from "next-intl/server";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { requireUser } from "@/features/auth/require-user";
import { calendarItems, indexItems, type CalendarItem } from "@/features/calendar/data";
import { calendarRange, dateKey, defaultZone, localInput, shiftDate, validDate, validZone, type CalendarView } from "@/features/calendar/dates";
import { EventForm } from "@/features/calendar/event-form";
import { CalendarDate } from "@/features/calendar/date-picker";

type Params = Record<string, string | string[] | undefined>;
export default async function Page({ params, searchParams }: {
  params: Promise<{ locale: string }>; searchParams: Promise<Params>;
}) {
  const { locale } = await params;
  const { user, supabase } = await requireUser(locale);
  const [{ data: prefs }, query, now, t] = await Promise.all([
    supabase.from("pomodoro_settings").select("timezone").eq("user_id", user.id).maybeSingle(),
    searchParams, getNow(), getTranslations("Calendar"),
  ]);
  const zone = validZone(prefs?.timezone ?? defaultZone);
  const today = dateKey(now, zone);
  const date = typeof query.date === "string" && validDate(query.date) ? query.date : today;
  const view: CalendarView = query.view === "day" || query.view === "week" || query.view === "month" ? query.view : "month";
  const range = calendarRange(date, view);
  const items = await calendarItems(supabase, user.id, range.start, range.end, zone, locale);
  const byDay = indexItems(items, range.days, zone);
  const url = (day: string, mode: CalendarView) => `/calendar?date=${day}&view=${mode}`;
  const dayLabel = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(new Date(day + "T12:00:00Z"));
  const time = (instant: string) => new Intl.DateTimeFormat(locale, { timeZone: zone, hour: "2-digit", minute: "2-digit" }).format(new Date(instant));
  const colors = {
    personal: "border-l-4 border-l-emerald-500 bg-emerald-500/10",
    group: "border-l-4 border-l-blue-500 bg-blue-500/10",
    task: "border-l-4 border-l-amber-500 bg-amber-500/10",
    tutor: "border-l-4 border-l-violet-500 bg-violet-500/10",
  };
  function agendaItem(item: CalendarItem, day: string) {
    return <article id={view === "day" ? `event-${item.id}` : `event-${item.id}-${day}`} key={item.id} className={`rounded-xl p-4 ${colors[item.kind]}`}>
      <p className="text-xs font-semibold text-muted-foreground">{t(item.kind)} · {time(item.start)}{item.end ? ` – ${time(item.end)}` : ""}</p>
      <h3 className={`mt-1 font-bold ${item.completed ? "line-through" : ""}`}>{item.title}</h3>
      {item.location && <p className="text-sm text-muted-foreground">{item.location}</p>}
      {item.description && <p className="mt-1 whitespace-pre-wrap text-sm">{item.description}</p>}
      {item.href && <Link href={item.href} className="mt-2 inline-block text-sm font-semibold text-primary">{t("openSource")}</Link>}
      {item.kind === "personal" && <details className="mt-3">
        <summary className="cursor-pointer text-sm font-semibold text-primary">{t("edit")}</summary>
        <div className="mt-3"><EventForm key={`${item.id}-${item.start}-${item.end}-${item.title}-${item.description}-${item.location}`}
          initial={{ id: item.id, title: item.title, description: item.description, location: item.location,
            start: localInput(item.start, zone), end: localInput(item.end!, zone) }} /></div>
      </details>}
    </article>;
  }
  const heading = view === "month" ? dayLabel(date, { month: "long", year: "numeric" })
    : view === "week" ? `${dayLabel(range.start, { day: "numeric", month: "short" })} – ${dayLabel(range.days[6], { day: "numeric", month: "short", year: "numeric" })}`
    : dayLabel(date, { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return <div className="mx-auto grid max-w-6xl gap-5">
    <header><h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
      <p className="mt-2 text-muted-foreground">{t("descriptionText")}</p></header>
    <section className="grid gap-4 rounded-2xl border bg-card p-3 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {([-1, 1] as const).map(direction => <Link key={direction} href={url(shiftDate(date, view, direction), view)}
            aria-label={t(direction === -1 ? "previous" : "next")} className="rounded-lg border p-2 hover:bg-secondary">
            {direction === -1 ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
          </Link>)}
          <Link href={url(today, view)} className="rounded-lg border px-3 py-2 text-sm font-semibold">{t("today")}</Link>
        </div>
        <div className="flex rounded-lg bg-secondary p-1">
          {(["day", "week", "month"] as const).map(mode => <Link key={mode} href={url(date, mode)}
            aria-current={view === mode ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-sm font-semibold ${view === mode ? "bg-card shadow-sm" : ""}`}>{t(mode)}</Link>)}
        </div>
      </div>
      <h2 className="text-xl font-bold capitalize">{heading}</h2>
      {view === "month" ? <div className="grid grid-cols-7 overflow-hidden rounded-xl border">
        {range.days.slice(0, 7).map(day => <div key={day} className="border-b bg-secondary p-1 text-center text-xs font-semibold sm:p-2">
          {dayLabel(day, { weekday: "short" })}</div>)}
        {range.days.map(day => {
          const entries = byDay.get(day) ?? [];
          return <div key={day} className={`relative min-h-16 min-w-0 border-b border-r p-1 pt-7 sm:min-h-28 sm:p-2 sm:pt-9 ${day.slice(0, 7) !== date.slice(0, 7) ? "bg-secondary/50 text-muted-foreground" : ""}`}>
            <CalendarDate day={day} label={String(Number(day.slice(-2)))} accessibleLabel={dayLabel(day, { dateStyle: "full" })}
              className="absolute inset-0 flex size-full items-start justify-start p-1 text-xs font-semibold hover:bg-secondary/40 sm:p-2 sm:text-sm"
              labelClassName={`inline-flex size-6 items-center justify-center rounded-full ${day === today ? "bg-primary text-primary-foreground" : ""}`} />
            <div className="pointer-events-none relative z-10 grid gap-1">{entries.slice(0, 3).map(item =>
              <Link key={item.id} href={url(day, "day") + `#event-${item.id}`}
                className={`pointer-events-auto min-w-0 truncate rounded px-1 text-[10px] font-medium sm:px-2 sm:py-1 sm:text-xs ${colors[item.kind]}`}>
                <span className="hidden sm:inline">{time(item.start)} </span>{item.title}</Link>)}
              {entries.length > 3 && <Link href={url(day, "day")} className="pointer-events-auto text-xs text-primary">+{entries.length - 3}</Link>}
            </div>
          </div>;
        })}
      </div> : <div className={view === "week" ? "grid gap-3 md:grid-cols-2 lg:grid-cols-3" : "grid gap-3"}>
        {range.days.map(day => {
          const entries = byDay.get(day) ?? [];
          return <section key={day} className="grid content-start gap-3 rounded-xl border p-3">
            <h3 className="font-semibold capitalize"><CalendarDate day={day} label={dayLabel(day, { weekday: "long", day: "numeric", month: "short" })}
              className="rounded-lg px-2 py-1 text-left hover:bg-secondary" /></h3>
            {entries.length ? entries.map(item => agendaItem(item, day)) : <p className="text-sm text-muted-foreground">{t("empty")}</p>}
          </section>;
        })}
      </div>}
      <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
        {(["personal", "group", "task", "tutor"] as const).map(kind => <span key={kind} className={`rounded px-2 py-1 ${colors[kind]}`}>{t(kind)}</span>)}
      </div>
      <p className="text-xs text-muted-foreground">{t("timezone", { zone })}</p>
    </section>
  </div>;
}
