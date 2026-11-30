import { useEffect, useState } from 'react';
import { ChargingTimeline } from '@/components/charging/ChargingTimeline';
import { useChargingRecommendation } from '@/hooks/useChargingRecommendation';
import { useCleanEnergyForecast } from '@/hooks/useCleanEnergyForecast';
import { averageShare } from '@/utils/chargingTimeline';
import { formatDateTime } from '@/utils/dateFormat';

const MIN_HOURS = 1;
const MAX_HOURS = 6;
const SLOW_RESPONSE_MS = 4000;

export function ChargingWindowLength() {
  const [hours, setHours] = useState(3);
  const [slow, setSlow] = useState(false);

  const { result, loading, error, requestRecommendation } = useChargingRecommendation();
  const forecast = useCleanEnergyForecast();
  const intervals = forecast.data ?? [];


  const waiting = loading || forecast.loading;
  useEffect(() => {
    if (!waiting) return;
    const id = setTimeout(() => setSlow(true), SLOW_RESPONSE_MS);
    return () => {
      clearTimeout(id);
      setSlow(false);
    };
  }, [waiting]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    requestRecommendation(hours);
  }

  const average = averageShare(intervals);
  const diff =
    result && average !== null ? result.avgCleanEnergyPercentage - average : null;

  return (
    <div>
      <form onSubmit={handleSubmit} className="charging-form">
        <label htmlFor="charging-hours">Charging time</label>
        <input
          id="charging-hours"
          type="range"
          min={MIN_HOURS}
          max={MAX_HOURS}
          step={1}
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
        />
        <span className="charging-form__value">{hours} h</span>
        <button type="submit" disabled={loading}>Find best window</button>
      </form>

      {waiting && (
        <p className="charging-status" role="status">
          {slow
            ? 'The server is waking up, this can take up to a minute…'
            : 'Loading…'}
        </p>
      )}
      {error && <p className="charging-error" role="alert">{error}</p>}
      {forecast.error && <p className="charging-error" role="alert">{forecast.error}</p>}

      {result && (
        <div className="charging-metrics">
          <div className="charging-metric">
            <div className="charging-metric__label">Start</div>
            <div className="charging-metric__value">
              {formatDateTime(result.windowDateTimeStart)}
            </div>
          </div>
          <div className="charging-metric">
            <div className="charging-metric__label">End</div>
            <div className="charging-metric__value">
              {formatDateTime(result.windowDateTimeEnd)}
            </div>
          </div>
          <div className="charging-metric">
            <div className="charging-metric__label">Clean energy in window</div>
            <div className="charging-metric__value charging-metric__value--big">
              {result.avgCleanEnergyPercentage.toFixed(1)}%
            </div>
            {diff !== null && (
              <div className="charging-metric__hint">
                {diff >= 0 ? '+' : ''}{diff.toFixed(1)} pp vs 48 h average
              </div>
            )}
          </div>
        </div>
      )}

      {intervals.length > 0 && (
        <ChargingTimeline
          intervals={intervals}
          windowStart={result?.windowDateTimeStart}
          windowEnd={result?.windowDateTimeEnd}
        />
      )}
    </div>
  );
}