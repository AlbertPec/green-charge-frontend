import type { ChargerScheduleSlot } from "../types/charger";
import { parseApiDate } from "./dateFormat";

const HOUR_MS = 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, "0");


/** Date -> "2026-11-29T14:30:00" (UTC, bez Z i bez milisekund), tak jak oczekuje backend */
export const toApiDateTime = (date: Date): string =>
  date.toISOString().slice(0, 19);

/** Pola formularza (czas lokalny): "2026-12-02", "13:30" -> Date */
export const fromLocalInputs = (date: string, time: string): Date =>
  new Date(`${date}T${time}`);

export const addHours = (date: Date, hours: number): Date =>
  new Date(date.getTime() + hours * HOUR_MS);

/** Czy [start, end) nakłada się na któryś z zajętych slotów (przedziały półotwarte) */
export const overlapsAnySlot = (
  start: Date,
  end: Date,
  slots: ChargerScheduleSlot[],
): boolean =>
  slots.some((slot) => {
    const slotStart = parseApiDate(slot.startTime);
    const slotEnd = parseApiDate(slot.endTime);
    return start < slotEnd && end > slotStart;
  });

/** Date -> "2026-12-02" w czasie lokalnym (wartość dla <input type="date">) */
export const toLocalDateInput = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;