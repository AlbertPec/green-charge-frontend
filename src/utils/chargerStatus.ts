import type { ChargerScheduleSlot } from "@/types/charger";
import { parseApiDate } from "@/utils/dateFormat";

export type Availability = { state: "free" } | { state: "busy"; until: Date };

/**
 * Czy ładowarka jest zajęta w chwili `now`. Jeśli kolejne sloty stykają się
 * ze sobą, "until" to koniec całego ciągu, a nie pierwszego slotu.
 */
export function getAvailability(slots: ChargerScheduleSlot[], now: Date): Availability {
  const parsed = slots
    .map((s) => ({ start: parseApiDate(s.startTime), end: parseApiDate(s.endTime) }))
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const current = parsed.find((s) => s.start <= now && now < s.end);
  if (!current) return { state: "free" };

  let until = current.end;
  for (const s of parsed) {
    if (s.start <= until && s.end > until) until = s.end;
  }
  return { state: "busy", until };
}