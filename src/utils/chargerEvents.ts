import type { EventInput } from "@fullcalendar/core";
import type { ChargerScheduleSlot, UtcLocalDateTime } from "@/types/charger";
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

/** Whether [from, to) includes `now`, used to hide charger-card status when out of range. */
export function rangeIncludes(
  from: UtcLocalDateTime,
  to: UtcLocalDateTime,
  now: Date,
): boolean {
  return parseApiDate(from) <= now && now < parseApiDate(to);
}