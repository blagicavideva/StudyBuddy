import { initialState, stateSchema, type Settings, type TimerState } from "./model";

export function createTimerStore(userId: string, settings: Settings) {
  const key = `studybuddy:pomodoro:v1:${userId}`;
  const server = initialState(settings);
  let snapshot = server,
    lastRaw: string | null | undefined,
    storageAvailable = true;
  const listeners = new Set<() => void>();
  function read() {
    if (typeof window === "undefined") return server;
    if (!storageAvailable) return snapshot;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== lastRaw) {
        lastRaw = raw;
        const parsed = raw ? stateSchema.safeParse(JSON.parse(raw)) : null;
        snapshot = parsed?.success ? parsed.data : server;
      }
    } catch {
      storageAvailable = false;
    }
    return snapshot;
  }
  return {
    getSnapshot: read,
    getServerSnapshot: () => server,
    isPersistent: () => storageAvailable,
    update(change: (state: TimerState) => TimerState) {
      const current = read(),
        next = change(current);
      if (next === current) return;
      snapshot = next;
      try {
        lastRaw = JSON.stringify(next);
        window.localStorage.setItem(key, lastRaw);
      } catch {
        storageAvailable = false;
      }
      listeners.forEach((listener) => listener());
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      const onStorage = (event: StorageEvent) => {
        if (event.key === key || event.key === null) listener();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("storage", onStorage);
      };
    },
  };
}
