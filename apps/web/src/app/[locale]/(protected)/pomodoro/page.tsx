import { getNow, getTranslations } from "next-intl/server";
import { requireUser } from "@/features/auth/require-user";
import { Pomodoro } from "@/features/pomodoro/pomodoro";
import { settingsSchema, intervalSchema, type Kind } from "@/features/pomodoro/model";
import { dateKey, studyStatistics, type StudySession } from "@/features/pomodoro/statistics";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { user, supabase } = await requireUser(locale);
  const t = await getTranslations("Pomodoro");
  const [preferences, profile, selected, totals] = await Promise.all([
    supabase.from("pomodoro_settings").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("timezone").eq("id", user.id).single(),
    supabase.from("user_subjects").select("subjects(id,name_sl,name_en)").eq("user_id", user.id),
    supabase.rpc("pomodoro_totals"),
  ]);
  for (const result of [preferences, profile, selected, totals])
    if (result.error) throw new Error(result.error.message);
  const preference = preferences.data;
  const settings = settingsSchema.parse({
    focusMinutes: preference?.focus_minutes ?? 25,
    shortBreakMinutes: preference?.short_break_minutes ?? 5,
    longBreakMinutes: preference?.long_break_minutes ?? 15,
    soundEnabled: preference?.sound_enabled ?? false,
    timeZone: preference?.timezone ?? profile.data!.timezone,
  });
  const subjects = (selected.data ?? [])
    .flatMap((row) =>
      row.subjects
        ? [
            {
              id: row.subjects.id,
              name: locale === "en" ? row.subjects.name_en : row.subjects.name_sl,
            },
          ]
        : [],
    )
    .sort((a, b) => a.name.localeCompare(b.name, locale));
  const sessions: StudySession[] = [];
  const now = (await getNow()).getTime(),
    cutoff = new Date(now - 8 * 86400000).toISOString();
  // Paginate: a busy user's statistics must not stop at Supabase's 1000-row cap.
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase
      .from("pomodoro_sessions")
      .select(
        "id,kind,subject_id,finished_at,duration_seconds,completed,active_intervals,subjects(name_sl,name_en)",
      )
      .eq("user_id", user.id)
      .eq("kind", "focus")
      .gte("finished_at", cutoff)
      .order("finished_at", { ascending: false })
      .order("id")
      .range(offset, offset + 999);
    if (error) throw new Error(error.message);
    for (const row of data ?? [])
      sessions.push({
        id: row.id,
        kind: row.kind as Kind,
        subjectId: row.subject_id,
        subject: row.subjects
          ? locale === "en"
            ? row.subjects.name_en
            : row.subjects.name_sl
          : t("deletedSubject"),
        finishedAt: Date.parse(row.finished_at),
        durationSeconds: row.duration_seconds,
        completed: row.completed,
        intervals: intervalSchema.array().parse(row.active_intervals),
      });
    if (!data || data.length < 1000) break;
  }
  const stats = studyStatistics(sessions, settings.timeZone, now);
  return (
    <div className="grid gap-7">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">{t("title")}</h1>
        <p className="mt-2 text-muted-foreground">{t("intro")}</p>
      </header>
      <Pomodoro
        key={user.id}
        userId={user.id}
        subjects={subjects}
        settings={settings}
        statistics={stats}
        totalSeconds={Number(totals.data?.[0]?.seconds ?? 0)}
        totalCycles={Number(totals.data?.[0]?.cycles ?? 0)}
        recent={sessions
          .filter((session) =>
            stats.days.some((day) => day.date === dateKey(session.finishedAt, settings.timeZone)),
          )
          .slice(0, 10)
          .map((session) => ({
            id: session.id,
            kind: session.kind,
            subjectId: session.subjectId,
            subject: session.subject,
            finishedAt: session.finishedAt,
            durationSeconds: session.durationSeconds,
            completed: session.completed,
          }))}
        timeZones={Intl.supportedValuesOf("timeZone")}
      />
    </div>
  );
}
