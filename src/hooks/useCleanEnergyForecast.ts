import { useEffect, useState } from 'react';
import { getForecast } from '@/api/energyAnalysisApi';
import type { CleanEnergyInterval } from '@/types/energy';

export function useCleanEnergyForecast() {
  const [data, setData] = useState<CleanEnergyInterval[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getForecast(controller.signal)
      .then((res) => setData(res.forecast ?? []))
      .catch((e) => {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : 'Unknown error');
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  return { data, loading, error };
}