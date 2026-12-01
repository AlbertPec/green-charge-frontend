import { useCallback, useEffect, useState } from "react";
import { getReservations } from "@/api/chargerApi";
import type { Reservation } from "@/types/charger";
import { getErrorMessage } from "@/utils/errorMessages";

export function useReservations() {
  const [data, setData] = useState<Reservation[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refetch = useCallback(() => setRefreshKey((key) => key + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getReservations(controller.signal)
      .then((reservations) => {
        if (!controller.signal.aborted) setData(reservations);
      })
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [refreshKey]);

  return { data, loading, error, refetch };
}
