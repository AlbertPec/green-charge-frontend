/** UTC LocalDateTime serialized without an offset, e.g. 2026-11-28T14:30:00. */
export type UtcLocalDateTime = string;

export interface Charger {
  id: number;
  name: string;
  location: string;
  powerKw: number;
}

export interface ChargerScheduleSlot {
  startTime: UtcLocalDateTime;
  endTime: UtcLocalDateTime;
  mine: boolean;
}

export type ReservationStatus = "ACTIVE" | "EXPIRED" | "CANCELLED";

export interface Reservation {
  id: number;
  chargerId: number;
  chargerName: string;
  startTime: UtcLocalDateTime;
  endTime: UtcLocalDateTime;
  status: ReservationStatus;
  createdAt: UtcLocalDateTime;
  cancelledAt: UtcLocalDateTime | null;
}

export interface CreateReservationRequest {
  chargerId: number;
  startTime: UtcLocalDateTime;
  durationHours: number;
}
