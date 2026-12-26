import { describe, expect, it, vi, afterEach } from "vitest";
import {
  initialState,
  pause,
  remaining,
  reset,
  resume,
  sessionSchema,
  settingsSchema,
  settle,
  start,
  stateSchema,
  type Settings,
  type TimerState,
} from "../../src/features/pomodoro/model";
import {
  dateKey,
  studyStatistics,
  type StudySession,
} from "../../src/features/pomodoro/statistics";
import { createTimerStore } from "../../src/features/pomodoro/store";
import { newSessionId } from "../../src/features/pomodoro/session-id";

const subject = "30000000-0000-4000-8000-000000000001";
const id = (n: number) => `90000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const settings: Settings = {
  focusMinutes: 1,
  shortBreakMinutes: 1,
  longBreakMinutes: 1,
  soundEnabled: false,
  timeZone: "Europe/Ljubljana",
};
const base = Date.UTC(2026, 11, 26, 10);
const initial = (): TimerState => ({ ...initialState(settings), subjectId: subject });

describe("Pomodoro state machine", () => {
  it("uses a deadline after a background tab wakes and completes exactly once", () => {
    const running = start(initial(), base, id(1));
    expect(remaining(running.run!, base + 15000)).toBe(45000);
    const completed = settle(running, base + 3600000);
    expect(completed.phase).toBe("short_break");
    expect(completed.completedFocus).toBe(1);
    expect(completed.pending[0].finishedAt).toBe(base + 60000);
    expect(completed.pending[0].intervals).toEqual([{ start: base, end: base + 60000 }]);
    expect(settle(completed, base + 7200000)).toBe(completed);
  });
  it("excludes paused time from a completed session", () => {
    const stopped = pause(start(initial(), base, id(2)), base + 20000);
    expect(remaining(stopped.run!, base + 250000)).toBe(40000);
    const completed = settle(resume(stopped, base + 300000), base + 340000);
    expect(completed.pending[0].intervals).toEqual([
      { start: base, end: base + 20000 },
      { start: base + 300000, end: base + 340000 },
    ]);
    expect(sessionSchema.safeParse(completed.pending[0]).success).toBe(true);
  });
  it("saves interrupted study time without increasing the completed cycle count", () => {
    const stopped = reset(pause(start(initial(), base, id(3)), base + 25000), base + 900000);
    expect(stopped.pending[0].completed).toBe(false);
    expect(stopped.pending[0].intervals).toEqual([{ start: base, end: base + 25000 }]);
    expect(stopped.completedFocus).toBe(0);
    expect(stopped.phase).toBe("focus");
    expect(reset(stopped, base + 910000)).toBe(stopped);
  });
  it("takes a long break after four completed focus cycles", () => {
    let state = initial(),
      now = base,
      counter = 10;
    for (let cycle = 1; cycle <= 4; cycle++) {
      state = settle(start(state, now, id(counter++)), now + 60000);
      now += 60000;
      expect(state.phase).toBe(cycle === 4 ? "long_break" : "short_break");
      if (cycle < 4) {
        state = settle(start(state, now, id(counter++)), now + 60000);
        now += 60000;
      }
    }
    expect(state.completedFocus).toBe(4);
    expect(state.pending.filter((session) => session.kind === "focus")).toHaveLength(4);
    expect(
      state.pending
        .filter((session) => session.kind !== "focus")
        .every((session) => session.subjectId === null),
    ).toBe(true);
  });
  it("restores a running session and does not discard completion when reset is clicked late", () => {
    const restored = stateSchema.parse(JSON.parse(JSON.stringify(start(initial(), base, id(4)))));
    expect(remaining(restored.run!, base + 30000)).toBe(30000);
    expect(reset(restored, base + 120000).pending[0].completed).toBe(true);
  });
  it("rejects overlapping intervals, invalid completions and unsupported time zones", () => {
    const saved = settle(start(initial(), base, id(5)), base + 60000).pending[0];
    expect(
      sessionSchema.safeParse({ ...saved, intervals: [{ start: base, end: base + 10000 }] })
        .success,
    ).toBe(false);
    expect(
      sessionSchema.safeParse({
        ...saved,
        completed: false,
        intervals: [
          { start: base, end: base + 40000 },
          { start: base + 30000, end: base + 50000 },
        ],
      }).success,
    ).toBe(false);
    expect(settingsSchema.safeParse({ ...settings, timeZone: "Invalid/Zone" }).success).toBe(false);
  });
});

function study(start: number, end: number, extra: Partial<StudySession> = {}): StudySession {
  return {
    id: id(50),
    kind: "focus",
    subjectId: subject,
    subject: "Programiranje",
    finishedAt: end,
    durationSeconds: (end - start) / 1000,
    completed: true,
    intervals: [{ start, end }],
    ...extra,
  };
}
describe("private study statistics", () => {
  it("splits time at the user's local midnight and excludes breaks", () => {
    const from = Date.UTC(2026, 11, 25, 22, 50),
      to = Date.UTC(2026, 11, 25, 23, 10);
    const stats = studyStatistics(
      [study(from, to), study(from, to, { kind: "short_break" })],
      "Europe/Ljubljana",
      base,
    );
    expect(stats.days.find((day) => day.date === "2026-12-25")?.seconds).toBe(600);
    expect(stats.todaySeconds).toBe(600);
    expect(stats.weekSeconds).toBe(1200);
    expect(stats.weekCycles).toBe(1);
    expect(stats.subjects[0].seconds).toBe(1200);
  });
  it.each([Date.UTC(2026, 2, 29, 0, 50), Date.UTC(2026, 9, 25, 0, 50)])(
    "uses actual elapsed time across DST at %s",
    (from) => {
      const stats = studyStatistics(
        [study(from, from + 1200000)],
        "Europe/Ljubljana",
        from + 3600000,
      );
      expect(stats.todaySeconds).toBe(1200);
    },
  );
  it("includes interrupted time but not an extra completed cycle, and honors western time zones", () => {
    const from = Date.UTC(2026, 11, 26, 0, 0);
    const stats = studyStatistics(
      [study(from, from + 30000, { completed: false })],
      "America/Los_Angeles",
      from + 60000,
    );
    expect(dateKey(from, "America/Los_Angeles")).toBe("2026-12-25");
    expect(stats.todaySeconds).toBe(30);
    expect(stats.weekCycles).toBe(0);
  });
});

afterEach(() => vi.unstubAllGlobals());
describe("timer persistence", () => {
  it("generates a valid session ID on local phone HTTP without crypto.randomUUID", () => {
    vi.stubGlobal("crypto", {
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(9);
        return bytes;
      },
    });
    expect(newSessionId()).toBe("09090909-0909-4909-8909-090909090909");
  });
  it("restores the timer for its owner without sharing it with another signed-in user", () => {
    const values = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => values.get(key) ?? null,
        setItem: (key: string, value: string) => values.set(key, value),
      },
    });
    const store = createTimerStore(id(70), settings);
    store.update(() => start(initial(), base, id(71)));
    expect(createTimerStore(id(70), settings).getSnapshot().run?.id).toBe(id(71));
    expect(createTimerStore(id(72), settings).getSnapshot().run).toBeNull();
  });
  it("keeps a working in-memory timer if browser storage rejects writes", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => null,
        setItem: () => {
          throw new Error("Storage blocked");
        },
      },
    });
    const store = createTimerStore(id(80), settings);
    store.update(() => start(initial(), base, id(81)));
    expect(store.isPersistent()).toBe(false);
    expect(store.getSnapshot().run?.id).toBe(id(81));
  });
});
