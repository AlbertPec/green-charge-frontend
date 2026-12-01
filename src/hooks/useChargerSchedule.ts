import { useCallback, useEffect, useState } from "react";
import { getChargerSchedule } from "@/api/chargerApi";
import type { ChargerScheduleSlot, UtcLocalDateTime } from "@/types/charger";
import { getErrorMessage } from "@/utils/errorMessages";

export function useChargerSchedule(
  chargerId: number | null,
  from: UtcLocalDateTime,
  to: UtcLocalDateTime
) {
  const [data, setData] = useState<ChargerScheduleSlot[] | null>(null);
  const [loading, setLoading] = useState(chargerId !== null);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const refetch = useCallback(() => setRefreshKey((key) => key + 1), []);

  useEffect(() => {
    if (chargerId === null) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    getChargerSchedule(chargerId, from, to, controller.signal)
      .then(setData)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(getErrorMessage(err));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [chargerId, from, to, refreshKey]);

  return { data, loading, error, refetch };
}