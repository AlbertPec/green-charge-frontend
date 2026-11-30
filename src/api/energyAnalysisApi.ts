import { httpGet } from "@/api/httpClient";
import { EnergyMix, ChargingRecommendation, ForecastResponse } from "@/types/energy";

export function getAverageEnergySources(signal?: AbortSignal): Promise<EnergyMix> {
  return httpGet<EnergyMix>("/energy/mix", undefined, signal );
}

export function getChargingRecommendation(
  windowHours: number
): Promise<ChargingRecommendation> {
  return httpGet<ChargingRecommendation>("/energy/optimal-charging-window", {
    windowHours,
  });
}

export function getForecast(signal?: AbortSignal): Promise<ForecastResponse> {
  return httpGet<ForecastResponse>('/energy/forecast', undefined, signal);
}
