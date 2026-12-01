import { useEffect, useState } from 'react';
import { getForecast } from '@/api/energyAnalysisApi';
import type { CleanEnergyInterval } from '@/types/energy';
import { getErrorMessage } from '@/utils/errorMessages';

export function useCleanEnergyForecast() {
  const [data, setData] = useState<CleanEnergyInterval[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getForecast(controller.signal)
      .then((res) => setData(res.forecast ?? []))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  return { data, loading, error };
}