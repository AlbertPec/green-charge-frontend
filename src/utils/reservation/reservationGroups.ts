import type { Reservation } from "@/types/charger";
import { parseApiDate } from "@/utils/dateFormat";

export type ReservationTab = "upcoming" | "past" | "cancelled";

const ms = (value: string) => parseApiDate(value).getTime();

export function groupReservations(
  reservations: Reservation[],
  now: Date,
): Record<ReservationTab, Reservation[]> {
  const upcoming: Reservation[] = [];
  const past: Reservation[] = [];
  const cancelled: Reservation[] = [];

  for (const r of reservations) {
    if (r.status === "CANCELLED") cancelled.push(r);
    else if (ms(r.endTime) > now.getTime()) upcoming.push(r);
    else past.push(r);
  }

  const newestFirst = (a: Reservation, b: Reservation) => ms(b.startTime) - ms(a.startTime);
  upcoming.sort((a, b) => ms(a.startTime) - ms(b.startTime));
  past.sort(newestFirst);
  cancelled.sort(newestFirst);

  return { upcoming, past, cancelled };
}

export const isInProgress = (r: Reservation, now: Date): boolean =>
  r.status === "ACTIVE" && ms(r.startTime) <= now.getTime() && now.getTime() < ms(r.endTime);

export const isCancellable = (r: Reservation, now: Date): boolean =>
  r.status === "ACTIVE" && ms(r.startTime) > now.getTime();

export const durationHours = (r: Reservation): number =>
  Math.round((ms(r.endTime) - ms(r.startTime)) / 3_600_000);