import { useMemo } from 'react';
import type { CleanEnergyInterval } from '@/types/energy';
import {
  axisTicks, buildTimeline, shareColor, toPercent,
} from '@/utils/energy/chargingTimeline';
import { formatDay, formatTime, parseApiDate } from '@/utils/dateFormat';
import { t } from '@/i18n';

interface ChargingTimelineProps {
  intervals: CleanEnergyInterval[];
  windowStart?: string;
  windowEnd?: string;
}

export function ChargingTimeline({ intervals, windowStart, windowEnd }: ChargingTimelineProps) {
  const model = useMemo(() => buildTimeline(intervals), [intervals]);
  const ticks = useMemo(
    () => (model ? axisTicks(model.startMs, model.endMs) : []),
    [model],
  );

  if (!model) return null;

  const { startMs, endMs, slots } = model;

  const win =
    windowStart && windowEnd
      ? {
          from: parseApiDate(windowStart).getTime(),
          to: parseApiDate(windowEnd).getTime(),
        }
      : null;

  const frameLeft = win ? toPercent(win.from, startMs, endMs) : 0;
  const frameWidth = win ? toPercent(win.to, startMs, endMs) - frameLeft : 0;

  const ariaLabel = win
    ? t('charging.timelineLabelWithWindow', {
        start: formatTime(windowStart!),
        end: formatTime(windowEnd!),
      })
    : t('charging.timelineLabel');

  return (
    <div className="tl">
      <div className="tl__plot" role="img" aria-label={ariaLabel}>
        {slots.map((s) => {
          const left = toPercent(s.fromMs, startMs, endMs);
          const width = toPercent(s.toMs, startMs, endMs) - left;
          const dimmed = win !== null && !(s.fromMs >= win.from && s.toMs <= win.to);

          return (
            <div
              key={s.fromMs}
              className={dimmed ? 'tl__bar tl__bar--dim' : 'tl__bar'}
              style={{
                left: `${left}%`,
                width: `calc(${width}% - 1px)`,
                height: `${Math.max(s.share, 2)}%`,
                background: shareColor(s.share),
              }}
              title={`${formatTime(new Date(s.fromMs))} · ${Math.round(s.share)}%`}
            />
          );
        })}

        {ticks
          .filter((t) => t.getHours() === 0)
          .map((t) => (
            <div
              key={t.getTime()}
              className="tl__day-line"
              style={{ left: `${toPercent(t.getTime(), startMs, endMs)}%` }}
            />
          ))}

        {win && (
          <div
            className="tl__frame"
            style={{ left: `${frameLeft}%`, width: `${frameWidth}%` }}
          />
        )}
      </div>

      <div className="tl__axis">
        {ticks.map((t) => (
          <div
            key={t.getTime()}
            className="tl__tick"
            style={{ left: `${toPercent(t.getTime(), startMs, endMs)}%` }}
          >
            <div>{formatTime(t)}</div>
            {t.getHours() === 0 && <div className="tl__tick-day">{formatDay(t)}</div>}
          </div>
        ))}
      </div>

      <div className="tl__legend">
        <span>{t('charging.lowerShare')}</span>
        {[25, 40, 55, 70, 85].map((v) => (
          <span key={v} className="tl__swatch" style={{ background: shareColor(v) }} />
        ))}
        <span>{t('charging.higherShare')}</span>
        <span className="tl__legend-note">{t('charging.intervalNote')}</span>
      </div>
    </div>
  );
}