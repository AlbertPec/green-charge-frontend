import type { EventInput } from "@fullcalendar/core";
import type { ChargerScheduleSlot, UtcLocalDateTime } from "@/types/charger";
import { parseApiDate } from "@/utils/dateFormat";

export function slotsToEvents(slots: ChargerScheduleSlot[]): EventInput[] {
  return slots.map((slot, index) => ({
    id: `${slot.startTime}-${index}`,
    title: slot.mine ? "Twoja rezerwacja" : "Zajęte",
    start: parseApiDate(slot.startTime),
    end: parseApiDate(slot.endTime),
    classNames: [slot.mine ? "cal-event--mine" : "cal-event--busy"],
  }));
}

/** Czy zakres [from, to) obejmuje chwilę `now` (do ukrywania statusu na karcie ładowarki). */
export function rangeIncludes(
  from: UtcLocalDateTime,
  to: UtcLocalDateTime,
  now: Date,
): boolean {
  return parseApiDate(from) <= now && now < parseApiDate(to);
}