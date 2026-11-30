"use client";

import { useEffect, useState } from "react";
import { getAverageEnergySources } from "@/api/energyAnalysisApi";
import { EnergyMix } from "@/types/energy";

export function useAverageEnergySources() {
  const [data, setData] = useState<EnergyMix | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    getAverageEnergySources(controller.signal)
      .then(setData)
      .catch((err) => {
        if (err.name !== "AbortError") setError(err.message); // anulowanie to nie błąd
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort(); // cleanup
  }, []);

  return { data, loading, error };
}
