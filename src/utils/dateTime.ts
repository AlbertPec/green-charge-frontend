import type { ChargerScheduleSlot } from "../types/charger";
import { parseApiDate } from "./dateFormat";

const HOUR_MS = 60 * 60 * 1000;
const pad = (n: number) => String(n).padStart(2, "0");


/** Convert a Date to the API's UTC format without Z or milliseconds. */
export const toApiDateTime = (date: Date): string =>
  date.toISOString().slice(0, 19);

/** Convert local form date and time values to a Date. */
export const fromLocalInputs = (date: string, time: string): Date =>
  new Date(`${date}T${time}`);

export const addHours = (date: Date, hours: number): Date =>
  new Date(date.getTime() + hours * HOUR_MS);

/** Whether [start, end) overlaps a busy slot (half-open intervals). */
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

/** Convert a Date to a local date string for <input type="date">. */
export const toLocalDateInput = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;