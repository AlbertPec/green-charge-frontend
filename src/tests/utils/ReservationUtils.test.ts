import type { ChargerScheduleSlot, Reservation } from "@/types/charger";
import {
  durationHours,
  groupReservations,
  isCancellable,
  isInProgress,
} from "@/utils/reservation/reservationGroups";
import { rangeIncludes, slotsToEvents } from "@/utils/reservation/chargerEvents";

const reservation = (
  id: number,
  startTime: string,
  endTime: string,
  status: Reservation["status"] = "ACTIVE",
): Reservation => ({
  id,
  chargerId: 1,
  chargerName: "Charger 1",
  startTime,
  endTime,
  status,
  createdAt: "2026-11-01T00:00:00",
  cancelledAt: status === "CANCELLED" ? "2026-11-01T00:00:00" : null,
});

describe("reservation utilities", () => {
  test("groupReservations sorts and assigns upcoming, past, and cancelled reservations", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    const upcomingLater = reservation(3, "2026-12-01T14:00:00", "2026-12-01T16:00:00");
    const upcomingSoon = reservation(2, "2026-12-01T12:30:00", "2026-12-01T13:30:00");
    const pastOlder = reservation(1, "2026-12-01T08:00:00", "2026-12-01T10:00:00");
    const pastNewer = reservation(4, "2026-12-01T10:00:00", "2026-12-01T11:59:00");
    const cancelledNewer = reservation(6, "2026-12-02T10:00:00", "2026-12-02T12:00:00", "CANCELLED");
    const cancelledOlder = reservation(5, "2026-12-01T09:00:00", "2026-12-01T10:00:00", "CANCELLED");

    const grouped = groupReservations(
      [pastOlder, upcomingLater, cancelledOlder, pastNewer, cancelledNewer, upcomingSoon],
      now,
    );

    expect(grouped.upcoming.map((r) => r.id)).toEqual([2, 3]);
    expect(grouped.past.map((r) => r.id)).toEqual([4, 1]);
    expect(grouped.cancelled.map((r) => r.id)).toEqual([6, 5]);
  });

  test("isInProgress and isCancellable handle interval boundaries", () => {
    const active = reservation(1, "2026-12-01T12:00:00", "2026-12-01T14:00:00");
    const cancelled = reservation(2, "2026-12-01T12:00:00", "2026-12-01T14:00:00", "CANCELLED");

    expect(isInProgress(active, new Date("2026-12-01T12:00:00Z"))).toBe(true);
    expect(isInProgress(active, new Date("2026-12-01T13:59:59Z"))).toBe(true);
    expect(isInProgress(active, new Date("2026-12-01T14:00:00Z"))).toBe(false);
    expect(isInProgress(cancelled, new Date("2026-12-01T12:30:00Z"))).toBe(false);

    expect(isCancellable(active, new Date("2026-12-01T11:59:59Z"))).toBe(true);
    expect(isCancellable(active, new Date("2026-12-01T12:00:00Z"))).toBe(false);
    expect(isCancellable(cancelled, new Date("2026-12-01T11:00:00Z"))).toBe(false);
  });

  test("durationHours calculates whole-hour reservation durations", () => {
    expect(durationHours(reservation(1, "2026-12-01T12:00:00", "2026-12-01T15:00:00"))).toBe(3);
    expect(durationHours(reservation(1, "2026-12-01T12:10:00", "2026-12-01T13:40:00"))).toBe(2);
  });

  test("reservation event mapping produces the expected calendar events", () => {
    const slots: ChargerScheduleSlot[] = [
      { startTime: "2026-12-01T12:00:00", endTime: "2026-12-01T14:00:00", mine: true },
      { startTime: "2026-12-01T15:00:00", endTime: "2026-12-01T16:00:00", mine: false },
    ];

    const events = slotsToEvents(slots);

    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      id: "2026-12-01T12:00:00-0",
      title: "Your reservation",
      classNames: ["cal-event--mine"],
    });
    expect(events[1]).toMatchObject({
      id: "2026-12-01T15:00:00-1",
      title: "Busy",
      classNames: ["cal-event--busy"],
    });
    expect(events[0].start).toEqual(parseApiDateForTest("2026-12-01T12:00:00"));
    expect(events[0].end).toEqual(parseApiDateForTest("2026-12-01T14:00:00"));

    expect(rangeIncludes("2026-12-01T12:00:00", "2026-12-01T14:00:00", new Date("2026-12-01T12:00:00Z"))).toBe(true);
    expect(rangeIncludes("2026-12-01T12:00:00", "2026-12-01T14:00:00", new Date("2026-12-01T14:00:00Z"))).toBe(false);
  });
});

function parseApiDateForTest(value: string): Date {
  return new Date(`${value}Z`);
}
