"use client";
import { startTransition, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Pause, Play, RotateCcw, Timer, CheckCircle2 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { ClientForm, useHydrated } from "@/components/client-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { saveSession, saveSettings } from "./actions";
import {
  pause,
  remaining,
  reset,
  resume,
  secondsFor,
  settingsSchema,
  settle,
  start,
  type Settings,
} from "./model";
import { createTimerStore } from "./store";
import { newSessionId } from "./session-id";
import type { studyStatistics, StudySession } from "./statistics";

type Props = {
  userId: string;
  subjects: { id: string; name: string }[];
  settings: Settings;
  statistics: ReturnType<typeof studyStatistics>;
  totalSeconds: number;
  totalCycles: number;
  recent: Omit<StudySession, "intervals">[];
  timeZones: string[];
};

export function Pomodoro({
  userId,
  subjects,
  settings,
  statistics,
  totalSeconds,
  totalCycles,
  recent,
  timeZones,
}: Props) {
  const t = useTranslations("Pomodoro"),
    errors = useTranslations("Errors"),
    locale = useLocale();
  const ready = useHydrated();
  const [store] = useState(() => createTimerStore(userId, settings));
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const [now, setNow] = useState(() => Date.now());
  const [retry, setRetry] = useState(0),
    [syncError, setSyncError] = useState("");
  const [draft, setDraft] = useState<Settings | null>(null),
    [settingsError, setSettingsError] = useState("");
  const [settingsSaved, setSettingsSaved] = useState(false),
    [savingSettings, setSavingSettings] = useState(false);
  const audio = useRef<AudioContext | null>(null),
    heard = useRef<string | null>(null);
  const job = state.pending[0];

  useEffect(() => {
    function update() {
      const time = Date.now();
      store.update((value) => settle(value, time));
      setNow(time);
    }
    const timer = window.setInterval(update, 250);
    const onVisible = () => {
      if (document.visibilityState === "visible") update();
    };
    const onOnline = () => setRetry((value) => value + 1);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onOnline);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onOnline);
    };
  }, [store]);

  useEffect(() => {
    if (!job || !ready) return;
    let disposed = false,
      timer: ReturnType<typeof setTimeout> | undefined;
    startTransition(async () => {
      try {
        const result = await saveSession(job, userId);
        if (disposed) return;
        if (result.error) throw new Error(result.error);
        setSyncError("");
        store.update((value) => ({
          ...value,
          pending: value.pending.filter((item) => item.id !== job.id),
        }));
      } catch (error) {
        if (disposed) return;
        setSyncError(
          error instanceof Error && error.message === "forbidden" ? "forbidden" : "failed",
        );
        timer = setTimeout(() => setRetry((value) => value + 1), 15000);
      }
    });
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [job, ready, retry, store, userId]);

  useEffect(() => {
    if (!state.notice || heard.current === state.notice.id) return;
    heard.current = state.notice.id;
    const context = audio.current;
    if (!state.settings.soundEnabled || !context || context.state !== "running") return;
    const oscillator = context.createOscillator(),
      gain = context.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.07, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.25);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.25);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
  }, [state.notice, state.settings.soundEnabled]);
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    [],
  );

  function enableAudio() {
    try {
      audio.current ??= new AudioContext();
      void audio.current.resume().catch(() => {});
    } catch {
      /* A visual completion notice is always available. */
    }
  }
  function begin() {
    if (state.settings.soundEnabled) enableAudio();
    store.update((value) =>
      value.run ? resume(value, Date.now()) : start(value, Date.now(), newSessionId()),
    );
  }

  const run = state.run,
    running = run?.deadline != null;
  const left = run ? remaining(run, now) : secondsFor(state.phase, state.settings) * 1000;
  const seconds = Math.ceil(left / 1000),
    display = `${Math.floor(seconds / 60)
      .toString()
      .padStart(2, "0")}:${(seconds % 60).toString().padStart(2, "0")}`;
  const progress = run ? 1 - left / (run.targetSeconds * 1000) : 0;
  const values = draft ?? state.settings;
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const minutes = (value: number) =>
    t("minutes", { value: number.format(Math.round(value / 6) / 10) });
  const maxDay = Math.max(60, ...statistics.days.map((day) => day.seconds));
  const formatDate = (value: number) =>
    new Intl.DateTimeFormat(locale, {
      timeZone: settings.timeZone,
      dateStyle: "medium",
      timeStyle: "short",
    }).format(value);

  return (
    <>
      <div className="grid items-start gap-6 xl:grid-cols-[1.1fr_1fr]">
        <section
          aria-label={t("timer")}
          className="grid gap-5 rounded-3xl border bg-card p-5 sm:p-8"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-semibold text-primary">
              <Timer className="size-5" aria-hidden />
              {t(state.phase)}
            </div>
            <span className="text-sm text-muted-foreground">
              {t("cycle", {
                count:
                  state.phase === "focus"
                    ? (state.completedFocus % 4) + 1
                    : state.completedFocus % 4 || 4,
              })}
            </span>
          </div>
          <label className="grid gap-2 text-sm font-medium">
            {t("subject")}
            <select
              aria-label={t("subject")}
              className="select"
              value={state.subjectId ?? ""}
              disabled={!ready || !!run}
              onChange={(event) =>
                store.update((value) => ({ ...value, subjectId: event.target.value || null }))
              }
            >
              <option value="">{t("chooseSubject")}</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
          {!subjects.length && (
            <p className="text-sm text-muted-foreground">
              {t("noSubjects")}{" "}
              <Link className="text-primary underline" href="/profile">
                {t("editProfile")}
              </Link>
            </p>
          )}
          <div
            className="mx-auto grid aspect-square w-full max-w-72 place-items-center rounded-full p-2"
            style={{
              background: `conic-gradient(var(--primary) ${progress * 360}deg, var(--secondary) 0deg)`,
            }}
          >
            <div className="grid size-full content-center justify-items-center rounded-full bg-card p-6">
              <span
                role="timer"
                aria-label={t("remaining")}
                aria-live="off"
                className="font-mono text-6xl font-semibold tabular-nums tracking-tight sm:text-7xl"
              >
                {display}
              </span>
              <span className="mt-3 text-sm text-muted-foreground">
                {run ? t(running ? "running" : "paused") : t("ready")}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {running ? (
              <Button size="lg" onClick={() => store.update((value) => pause(value, Date.now()))}>
                <Pause aria-hidden />
                {t("pause")}
              </Button>
            ) : (
              <Button
                size="lg"
                disabled={
                  !ready ||
                  (!run &&
                    state.phase === "focus" &&
                    !subjects.some((subject) => subject.id === state.subjectId))
                }
                onClick={begin}
              >
                <Play aria-hidden />
                {t(run ? "resume" : state.phase === "focus" ? "start" : "startBreak")}
              </Button>
            )}
            <Button
              size="lg"
              variant="outline"
              disabled={!ready || !run}
              onClick={() => store.update((value) => reset(value, Date.now()))}
            >
              <RotateCcw aria-hidden />
              {t("reset")}
            </Button>
            {!run && state.phase !== "focus" && (
              <Button
                variant="ghost"
                onClick={() =>
                  store.update((value) => ({ ...value, phase: "focus", notice: null }))
                }
              >
                {t("skipBreak")}
              </Button>
            )}
          </div>
          {state.notice && (
            <div role="status" className="flex gap-3 rounded-xl bg-primary/10 p-4 text-sm">
              <CheckCircle2 className="size-5 shrink-0 text-primary" aria-hidden />
              <p>
                {t(state.notice.kind === "focus" ? "focusFinished" : "breakFinished")}{" "}
                {t("next", { phase: t(state.phase) })}
              </p>
            </div>
          )}
          {state.pending.length > 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              {t(syncError ? "saveRetry" : "syncing", { count: state.pending.length })}
              {syncError && (
                <Button variant="link" onClick={() => setRetry((value) => value + 1)}>
                  {t("retry")}
                </Button>
              )}
            </p>
          )}
          {ready && !store.isPersistent() && (
            <p role="alert" className="text-sm text-destructive">
              {t("storageUnavailable")}
            </p>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">{t("timerHelp")}</p>
        </section>

        <ClientForm
          className="grid gap-4 rounded-3xl border bg-card p-5 sm:p-7"
          busy={savingSettings || !!run}
          onSubmit={(event) => {
            event.preventDefault();
            const parsed = settingsSchema.safeParse(values);
            if (!parsed.success) {
              setSettingsError("invalidInput");
              return;
            }
            setSavingSettings(true);
            setSettingsError("");
            setSettingsSaved(false);
            startTransition(async () => {
              try {
                const result = await saveSettings(parsed.data, userId);
                if (result.error) {
                  setSettingsError(result.error);
                  return;
                }
                store.update((value) => ({ ...value, settings: parsed.data }));
                setDraft(null);
                setSettingsSaved(true);
              } catch {
                setSettingsError("failed");
              } finally {
                setSavingSettings(false);
              }
            });
          }}
        >
          <h2 className="text-lg font-semibold">{t("settings")}</h2>
          {(
            [
              ["focusMinutes", 180],
              ["shortBreakMinutes", 60],
              ["longBreakMinutes", 120],
            ] as const
          ).map(([key, max]) => (
            <label key={key} className="grid gap-2 text-sm">
              {t(key)}
              <Input
                type="number"
                min={1}
                max={max}
                step={1}
                required
                value={values[key]}
                onChange={(event) => setDraft({ ...values, [key]: Number(event.target.value) })}
              />
            </label>
          ))}
          <label className="grid gap-2 text-sm">
            {t("timeZone")}
            <select
              aria-label={t("timeZone")}
              className="select"
              value={values.timeZone}
              onChange={(event) => setDraft({ ...values, timeZone: event.target.value })}
            >
              {[...new Set([values.timeZone, ...timeZones])].sort().map((zone) => (
                <option key={zone} value={zone}>
                  {zone}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-start gap-3 text-sm">
            <input
              className="mt-1 accent-primary"
              type="checkbox"
              checked={values.soundEnabled}
              onChange={(event) => {
                setDraft({ ...values, soundEnabled: event.target.checked });
                if (event.target.checked) enableAudio();
              }}
            />
            <span>{t("sound")}</span>
          </label>
          <Button type="submit">{t(savingSettings ? "saving" : "saveSettings")}</Button>
          {settingsError && (
            <p role="alert" className="text-sm text-destructive">
              {errors(settingsError)}
            </p>
          )}
          {settingsSaved && (
            <p role="status" className="text-sm text-primary">
              {t("settingsSaved")}
            </p>
          )}
          <p className="text-xs text-muted-foreground">{t("settingsHelp")}</p>
        </ClientForm>
      </div>

      <section aria-label={t("statistics")} className="grid gap-5">
        <div>
          <h2 className="text-2xl font-bold">{t("statistics")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("statisticsHelp", { zone: settings.timeZone })}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            [t("today"), minutes(statistics.todaySeconds)],
            [t("lastSevenDays"), minutes(statistics.weekSeconds)],
            [t("allTime"), minutes(totalSeconds)],
            [t("completedCycles"), number.format(totalCycles)],
          ].map(([label, value]) => (
            <div key={label} className="rounded-2xl border bg-card p-4">
              <p className="text-xs text-muted-foreground">{label}</p>
              <p
                className="mt-2 text-2xl font-bold"
                data-testid={label === t("completedCycles") ? "completed-cycles" : undefined}
              >
                {value}
              </p>
            </div>
          ))}
        </div>
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border bg-card p-5">
            <h3 className="font-semibold">{t("weeklyChart")}</h3>
            <ol className="mt-5 grid grid-cols-7 items-end gap-2">
              {statistics.days.map((day) => (
                <li key={day.date} className="grid min-w-0 gap-2 text-center text-xs">
                  <span className="truncate" title={minutes(day.seconds)}>
                    {number.format(Math.round(day.seconds / 60))}
                  </span>
                  <div className="flex h-32 items-end rounded-lg bg-secondary/50" aria-hidden>
                    <div
                      className="w-full rounded-lg bg-primary"
                      style={{
                        height: `${day.seconds ? Math.max(3, (day.seconds / maxDay) * 100) : 0}%`,
                      }}
                    />
                  </div>
                  <time dateTime={day.date} title={`${day.date}: ${minutes(day.seconds)}`}>
                    {new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(
                      new Date(`${day.date}T12:00:00Z`),
                    )}
                  </time>
                </li>
              ))}
            </ol>
            <p className="mt-3 text-xs text-muted-foreground">{t("chartUnits")}</p>
          </div>
          <div className="rounded-2xl border bg-card p-5">
            <h3 className="font-semibold">{t("bySubject")}</h3>
            <ul className="mt-4 grid gap-4">
              {statistics.subjects.map((subject) => (
                <li key={subject.id ?? "deleted"}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="min-w-0 break-words">{subject.name}</span>
                    <span className="shrink-0 font-semibold">{minutes(subject.seconds)}</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-secondary" aria-hidden>
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${statistics.weekSeconds ? (subject.seconds / statistics.weekSeconds) * 100 : 0}%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            {!statistics.subjects.length && (
              <p className="mt-4 text-sm text-muted-foreground">{t("noSessions")}</p>
            )}
          </div>
        </div>
        <div className="overflow-x-auto rounded-2xl border bg-card p-5">
          <h3 className="mb-4 font-semibold">{t("recent")}</h3>
          {recent.length ? (
            <table className="w-full text-left text-sm">
              <thead>
                <tr>
                  {[t("date"), t("subject"), t("studyTime"), t("result")].map((label) => (
                    <th key={label} className="border-b p-2 font-medium">
                      {label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {recent.map((session) => (
                  <tr key={session.id}>
                    <td className="p-2">{formatDate(session.finishedAt)}</td>
                    <td className="p-2">{session.subject}</td>
                    <td className="p-2">{minutes(session.durationSeconds)}</td>
                    <td className="p-2">{t(session.completed ? "completed" : "interrupted")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-muted-foreground">{t("noSessions")}</p>
          )}
        </div>
      </section>
    </>
  );
}
