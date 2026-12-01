import type { EventInput } from "@fullcalendar/core";
import type { ChargerScheduleSlot, Reservation, UtcLocalDateTime } from "@/types/charger";
import { parseApiDate } from "@/utils/dateFormat";
import { t } from "@/i18n";

export function slotsToEvents(slots: ChargerScheduleSlot[]): EventInput[] {
  return slots.map((slot, index) => ({
    id: `${slot.startTime}-${index}`,
    title: slot.mine ? t("calendar.mine") : t("calendar.busy"),
    start: parseApiDate(slot.startTime),
    end: parseApiDate(slot.endTime),
    classNames: [slot.mine ? "cal-event--mine" : "cal-event--busy"],
  }));
}

export function reservationsToEvents(
  reservations: Reservation[],
): EventInput[] {
  return reservations
    .filter((reservation) => reservation.status !== "CANCELLED")
    .map((reservation) => ({
      id: `reservation-${reservation.id}`,
      title: reservation.chargerName,
      start: parseApiDate(reservation.startTime),
      end: parseApiDate(reservation.endTime),
      classNames: ["cal-event--mine"],
      backgroundColor: chargerColor(reservation.chargerId),
      borderColor: chargerColor(reservation.chargerId),
      textColor: "#fff",
    }));
}

function chargerColor(chargerId: number): string {
  const hue = (chargerId * 137.508) % 360;
  return `hsl(${hue.toFixed(1)}, 65%, 40%)`;
}

/** Whether [from, to) includes `now`, used to hide charger-card status when out of range. */
export function rangeIncludes(
  from: UtcLocalDateTime,
  to: UtcLocalDateTime,
  now: Date,
): boolean {
  return parseApiDate(from) <= now && now < parseApiDate(to);
}