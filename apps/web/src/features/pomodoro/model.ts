import { z } from "zod";

export const kindSchema = z.enum(["focus", "short_break", "long_break"]);
const millis = z.number().int().nonnegative().max(8640000000000000);
export const intervalSchema = z.object({ start: millis, end: millis });
export const settingsSchema = z.object({
  focusMinutes: z.number().int().min(1).max(180),
  shortBreakMinutes: z.number().int().min(1).max(60),
  longBreakMinutes: z.number().int().min(1).max(120),
  soundEnabled: z.boolean(),
  timeZone: z
    .string()
    .min(1)
    .max(80)
    .refine((value) => {
      try {
        new Intl.DateTimeFormat("en", { timeZone: value });
        return true;
      } catch {
        return false;
      }
    }),
});
export type Settings = z.infer<typeof settingsSchema>;
export type Kind = z.infer<typeof kindSchema>;
export type Interval = z.infer<typeof intervalSchema>;

export const sessionSchema = z
  .object({
    id: z.uuid(),
    kind: kindSchema,
    subjectId: z.uuid().nullable(),
    startedAt: millis,
    finishedAt: millis,
    targetSeconds: z.number().int().min(60).max(10800),
    completed: z.boolean(),
    intervals: z.array(intervalSchema).min(1).max(1000),
  })
  .superRefine((value, ctx) => {
    let end = value.startedAt,
      total = 0;
    for (const interval of value.intervals) {
      if (interval.start < end || interval.end <= interval.start || interval.end > value.finishedAt)
        ctx.addIssue({ code: "custom", message: "invalid intervals" });
      end = interval.end;
      total += interval.end - interval.start;
    }
    const max = value.kind === "focus" ? 10800 : value.kind === "short_break" ? 3600 : 7200;
    if (
      value.finishedAt < value.startedAt ||
      total < 1000 ||
      total > value.targetSeconds * 1000 ||
      value.targetSeconds > max ||
      (value.completed && total !== value.targetSeconds * 1000) ||
      (value.kind === "focus" ? !value.subjectId : value.subjectId !== null)
    )
      ctx.addIssue({ code: "custom", message: "invalid session" });
  });
export type Session = z.infer<typeof sessionSchema>;
const runSchema = z.object({
  id: z.uuid(),
  kind: kindSchema,
  subjectId: z.uuid().nullable(),
  startedAt: millis,
  targetSeconds: z.number().int().min(60).max(10800),
  remainingMs: z.number().min(0).max(10800000),
  deadline: millis.nullable(),
  intervalStart: millis.nullable(),
  intervals: z.array(intervalSchema).max(1000),
});
export const stateSchema = z.object({
  version: z.literal(1),
  settings: settingsSchema,
  phase: kindSchema,
  subjectId: z.uuid().nullable(),
  completedFocus: z.number().int().nonnegative(),
  run: runSchema.nullable(),
  pending: z.array(sessionSchema),
  notice: z.object({ id: z.uuid(), kind: kindSchema }).nullable(),
});
export type TimerState = z.infer<typeof stateSchema>;
type Run = NonNullable<TimerState["run"]>;

export function initialState(settings: Settings): TimerState {
  return {
    version: 1,
    settings,
    phase: "focus",
    subjectId: null,
    completedFocus: 0,
    run: null,
    pending: [],
    notice: null,
  };
}
export function secondsFor(kind: Kind, settings: Settings) {
  return (
    (kind === "focus"
      ? settings.focusMinutes
      : kind === "short_break"
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes) * 60
  );
}
export function remaining(run: Run, now: number) {
  return run.deadline === null
    ? run.remainingMs
    : Math.max(0, Math.min(run.remainingMs, run.deadline - now));
}
function intervalsUntil(run: Run, now: number) {
  if (run.intervalStart === null || run.deadline === null) return run.intervals;
  const end = Math.min(now, run.deadline);
  return end > run.intervalStart
    ? [...run.intervals, { start: run.intervalStart, end }]
    : run.intervals;
}
function finish(state: TimerState, now: number, completed: boolean): TimerState {
  const run = state.run!;
  const intervals = intervalsUntil(run, now);
  const session: Session = {
    id: run.id,
    kind: run.kind,
    subjectId: run.subjectId,
    startedAt: run.startedAt,
    finishedAt: now,
    targetSeconds: run.targetSeconds,
    completed,
    intervals,
  };
  const pending =
    sessionSchema.safeParse(session).success &&
    !state.pending.some((item) => item.id === session.id)
      ? [...state.pending, session]
      : state.pending;
  const count = state.completedFocus + (completed && run.kind === "focus" ? 1 : 0);
  const phase = !completed
    ? run.kind
    : run.kind === "focus"
      ? count % 4 === 0
        ? "long_break"
        : "short_break"
      : "focus";
  return {
    ...state,
    run: null,
    pending,
    completedFocus: count,
    phase,
    notice: completed ? { id: run.id, kind: run.kind } : null,
  };
}
export function settle(state: TimerState, now: number) {
  return state.run?.deadline != null && now >= state.run.deadline
    ? finish(state, state.run.deadline, true)
    : state;
}
export function start(state: TimerState, now: number, id: string): TimerState {
  if (state.run || (state.phase === "focus" && !state.subjectId)) return state;
  const targetSeconds = secondsFor(state.phase, state.settings);
  return {
    ...state,
    notice: null,
    run: {
      id,
      kind: state.phase,
      subjectId: state.phase === "focus" ? state.subjectId : null,
      startedAt: now,
      targetSeconds,
      remainingMs: targetSeconds * 1000,
      deadline: now + targetSeconds * 1000,
      intervalStart: now,
      intervals: [],
    },
  };
}
export function pause(state: TimerState, now: number): TimerState {
  const current = settle(state, now);
  if (!current.run || current.run.deadline === null) return current;
  return {
    ...current,
    run: {
      ...current.run,
      remainingMs: remaining(current.run, now),
      intervals: intervalsUntil(current.run, now),
      deadline: null,
      intervalStart: null,
    },
  };
}
export function resume(state: TimerState, now: number): TimerState {
  if (!state.run || state.run.deadline !== null) return state;
  return {
    ...state,
    run: { ...state.run, deadline: now + state.run.remainingMs, intervalStart: now },
  };
}
export function reset(state: TimerState, now: number): TimerState {
  const current = settle(state, now);
  return current.run ? finish(current, now, false) : current;
}
