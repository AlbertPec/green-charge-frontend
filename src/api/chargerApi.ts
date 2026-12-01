import { httpDelete, httpGet, httpPost } from "@/api/httpClient";
import type {
  Charger,
  ChargerScheduleSlot,
  CreateReservationRequest,
  Reservation,
  UtcLocalDateTime,
} from "@/types/charger";

const USER_ID_STORAGE_KEY = "green-charge-user-id";

function getUserId(): string {
  const existingUserId = localStorage.getItem(USER_ID_STORAGE_KEY);
  if (existingUserId) return existingUserId;

  const userId = crypto.randomUUID();
  localStorage.setItem(USER_ID_STORAGE_KEY, userId);
  return userId;
}

function getUserHeaders(): Record<string, string> {
  return { "X-User-Id": getUserId() };
}

export function getChargers(signal?: AbortSignal): Promise<Charger[]> {
  return httpGet<Charger[]>("/api/chargers", undefined, signal);
}

export function getChargerSchedule(
  chargerId: number,
  from: UtcLocalDateTime,
  to: UtcLocalDateTime,
  signal?: AbortSignal
): Promise<ChargerScheduleSlot[]> {
  return httpGet<ChargerScheduleSlot[]>(
    `/api/chargers/${chargerId}/schedule`,
    { from, to },
    signal,
    getUserHeaders()
  );
}

export function getReservations(signal?: AbortSignal): Promise<Reservation[]> {
  return httpGet<Reservation[]>(
    "/api/reservations",
    undefined,
    signal,
    getUserHeaders()
  );
}

export function createReservation(
  request: CreateReservationRequest
): Promise<Reservation> {
  return httpPost<Reservation>(
    "/api/reservations",
    request,
    getUserHeaders()
  );
}

export function cancelReservation(reservationId: number): Promise<void> {
  return httpDelete(
    `/api/reservations/${reservationId}`,
    getUserHeaders()
  );
}
