"use client";

import { useState } from "react";
import { getChargingRecommendation } from "@/api/energyAnalysisApi";
import { ChargingRecommendation } from "@/types/energy";

export function useChargingRecommendation() {
  const [result, setResult] = useState<ChargingRecommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function requestRecommendation(hours: number) {
    setLoading(true);
    setError(null);

    try {
      const data = await getChargingRecommendation(hours);
      setResult(data);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return { result, loading, error, requestRecommendation };
}
