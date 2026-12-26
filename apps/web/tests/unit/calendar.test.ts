import { describe, expect, it } from "vitest";
import { addDays, calendarRange, dayBoundary, inputInstant, localInput, shiftDate, validDate } from "../../src/features/calendar/dates";

describe("calendar dates", () => {
  it("builds Monday-first months and weeks across years", () => {
    const month = calendarRange("2026-12-26", "month");
    expect(month.start).toBe("2026-11-30");
    expect(month.end).toBe("2027-01-04");
    expect(calendarRange("2027-01-01", "week").start).toBe("2026-12-28");
    expect(shiftDate("2026-01-31", "month", 1)).toBe("2026-02-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(validDate("2026-02-30")).toBe(false);
  });
  it("handles daylight saving transitions and rejects nonexistent local times", () => {
    const zone = "Europe/Ljubljana";
    expect(dayBoundary("2026-03-29", zone)).toBe("2026-03-28T23:00:00.000Z");
    expect(dayBoundary("2026-03-30", zone)).toBe("2026-03-29T22:00:00.000Z");
    expect(inputInstant("2026-03-29T02:30", zone)).toBeNull();
    expect(inputInstant("2026-10-25T02:30", zone)).toBe("2026-10-25T00:30:00.000Z");
    expect(localInput("2026-10-25T00:30:00.000Z", zone)).toBe("2026-10-25T02:30");
  });
});
