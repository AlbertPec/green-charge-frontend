import { useEffect, useState } from "react";
import { getChargers } from "@/api/chargerApi";
import type { Charger } from "@/types/charger";
import { getErrorMessage } from "@/utils/errorMessages";

export function useChargers() {
  const [data, setData] = useState<Charger[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getChargers(controller.signal)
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
  }, []);

  return { data, loading, error };
}
