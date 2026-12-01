import { useState } from "react";
import {
  cancelReservation as cancelReservationRequest,
  createReservation as createReservationRequest,
} from "@/api/chargerApi";
import type {
  CreateReservationRequest,
  Reservation,
} from "@/types/charger";

export function useReservationActions() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create(request: CreateReservationRequest): Promise<Reservation> {
    setLoading(true);
    setError(null);

    try {
      return await createReservationRequest(request);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  async function cancel(reservationId: number): Promise<void> {
    setLoading(true);
    setError(null);

    try {
      await cancelReservationRequest(reservationId);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  }

  return {
    createReservation: create,
    cancelReservation: cancel,
    loading,
    error,
  };
}
