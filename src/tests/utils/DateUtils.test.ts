import {
  addHours,
  fromLocalInputs,
  overlapsAnySlot,
  toApiDateTime,
  toLocalDateInput,
} from "@/utils/dateTime";
import {
  formatDateTime,
  formatDay,
  formatTime,
  parseApiDate,
} from "@/utils/dateFormat";
import type { ChargerScheduleSlot } from "@/types/charger";

describe("date utilities", () => {
  test("fromLocalInputs and toLocalDateInput round-trip local dates", () => {
    const date = fromLocalInputs("2026-12-01", "14:30");

    expect(date.getFullYear()).toBe(2026);
    expect(date.getMonth()).toBe(11);
    expect(date.getDate()).toBe(1);
    expect(date.getHours()).toBe(14);
    expect(date.getMinutes()).toBe(30);
    expect(toLocalDateInput(date)).toBe("2026-12-01");
  });

  test("overlapsAnySlot handles starts, ends, and adjacent half-open intervals", () => {
    const slot: ChargerScheduleSlot = {
      startTime: "2026-12-01T12:00:00Z",
      endTime: "2026-12-01T14:00:00Z",
      mine: false,
    };
    const at = (hour: number, minute = 0) =>
      new Date(Date.UTC(2026, 11, 1, hour, minute));

    expect(overlapsAnySlot(at(11), at(12), [slot])).toBe(false);
    expect(overlapsAnySlot(at(14), at(15), [slot])).toBe(false);
    expect(overlapsAnySlot(at(11, 30), at(12, 30), [slot])).toBe(true);
    expect(overlapsAnySlot(at(13), at(15), [slot])).toBe(true);
  });

  test("parseApiDate and format helpers preserve local display behavior", () => {
    const localDateTime = parseApiDate("2026-12-01T14:30:00");
    const zonedDate = parseApiDate("2026-12-01T14:30:00+02:00");

    expect(localDateTime.toISOString()).toBe(
      new Date("2026-12-01T14:30:00Z").toISOString(),
    );
    expect(zonedDate.toISOString()).toBe("2026-12-01T12:30:00.000Z");

    expect(formatTime(localDateTime)).toBe(
      new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      }).format(localDateTime),
    );
    expect(formatDay(localDateTime)).toContain("Dec");
    expect(formatDateTime(localDateTime)).toBe(
      new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
      }).format(localDateTime),
    );
  });

  test("addHours and toApiDateTime handle elapsed time across DST boundaries", () => {
    const beforeDst = new Date(2026, 2, 29, 0, 30);
    const afterOneHour = addHours(beforeDst, 1);
    const afterTwoHours = addHours(beforeDst, 2);

    expect(afterOneHour.getTime() - beforeDst.getTime()).toBe(3_600_000);
    expect(afterTwoHours.getTime() - beforeDst.getTime()).toBe(7_200_000);

    const utc = new Date("2026-12-01T14:30:15.987Z");
    expect(toApiDateTime(utc)).toBe("2026-12-01T14:30:15");
  });
});
