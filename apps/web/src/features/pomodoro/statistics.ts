import type { Interval, Kind } from "./model";

export type StudySession = {
  id: string;
  kind: Kind;
  subjectId: string | null;
  subject: string;
  finishedAt: number;
  durationSeconds: number;
  completed: boolean;
  intervals: Interval[];
};
export function dateKey(time: number, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(time);
  const get = (kind: string) => parts.find((part) => part.type === kind)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function studyStatistics(sessions: StudySession[], timeZone: string, now: number) {
  const today = dateKey(now, timeZone);
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${today}T12:00:00Z`);
    date.setUTCDate(date.getUTCDate() - 6 + index);
    return { date: date.toISOString().slice(0, 10), seconds: 0, cycles: 0 };
  });
  const subjects = new Map<
    string,
    { id: string | null; name: string; seconds: number; cycles: number }
  >();
  for (const session of sessions) {
    if (session.kind !== "focus") continue;
    const subjectKey = session.subjectId ?? "deleted";
    const subject = subjects.get(subjectKey) ?? {
      id: session.subjectId,
      name: session.subject,
      seconds: 0,
      cycles: 0,
    };
    const completedDay = days.find((day) => day.date === dateKey(session.finishedAt, timeZone));
    if (session.completed && completedDay) {
      completedDay.cycles++;
      subject.cycles++;
    }
    for (const interval of session.intervals) {
      let cursor = interval.start;
      while (cursor < interval.end) {
        const dayKey = dateKey(cursor, timeZone);
        let end = interval.end;
        if (dateKey(interval.end - 1, timeZone) !== dayKey) {
          // Find the next local midnight. This also handles 23/25-hour DST days.
          let low = cursor + 1,
            high = interval.end;
          while (low < high) {
            const mid = Math.floor((low + high) / 2);
            if (dateKey(mid, timeZone) === dayKey) low = mid + 1;
            else high = mid;
          }
          end = low;
        }
        const day = days.find((item) => item.date === dayKey);
        if (day) {
          const seconds = (end - cursor) / 1000;
          day.seconds += seconds;
          subject.seconds += seconds;
        }
        cursor = end;
      }
    }
    if (subject.seconds || subject.cycles) subjects.set(subjectKey, subject);
  }
  return {
    days,
    subjects: [...subjects.values()].sort((a, b) => b.seconds - a.seconds),
    todaySeconds: days[6].seconds,
    weekSeconds: days.reduce((sum, day) => sum + day.seconds, 0),
    weekCycles: days.reduce((sum, day) => sum + day.cycles, 0),
  };
}
