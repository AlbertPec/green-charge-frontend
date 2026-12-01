import type { CleanEnergyInterval } from '@/types/energy';
import { parseApiDate } from '@/utils/dateFormat';


export interface TimelineSlot {
  fromMs: number;
  toMs: number;
  share: number;
}

export interface TimelineModel {
  startMs: number;
  endMs: number;
  slots: TimelineSlot[];
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export function buildTimeline(intervals: CleanEnergyInterval[]): TimelineModel | null {
  const slots = intervals
    .map((i) => ({
      fromMs: parseApiDate(i.from).getTime(),
      toMs: parseApiDate(i.to).getTime(),
      share: i.cleanEnergyPercentage,
    }))
    .filter((s) => Number.isFinite(s.fromMs) && Number.isFinite(s.toMs) && s.toMs > s.fromMs)
    .sort((a, b) => a.fromMs - b.fromMs);

  if (slots.length === 0) return null;
  return {
    startMs: slots[0].fromMs,
    endMs: Math.max(...slots.map((slot) => slot.toMs)),
    slots,
  };
}

export function averageShare(intervals: CleanEnergyInterval[]): number | null {
  if (intervals.length === 0) return null;
  return intervals.reduce((sum, i) => sum + i.cleanEnergyPercentage, 0) / intervals.length;
}

export function toPercent(ms: number, startMs: number, endMs: number): number {
  return clamp((ms - startMs) / (endMs - startMs), 0, 1) * 100;
}


export function shareColor(share: number): string {
  const t = clamp((share - 20) / 70, 0, 1);
  return `hsl(${Math.round(12 + t * 128)}, 55%, 52%)`;
}


export function axisTicks(startMs: number, endMs: number): Date[] {
  const t = new Date(startMs);
  t.setMinutes(0, 0, 0);
  t.setHours(t.getHours() + 1);
  while (t.getHours() % 6 !== 0) t.setHours(t.getHours() + 1);

  const ticks: Date[] = [];
  while (t.getTime() < endMs) {
    ticks.push(new Date(t));
    t.setHours(t.getHours() + 6);
  }
  return ticks;
}

const dateTimeFmt = new Intl.DateTimeFormat(undefined, {
  weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
});
const timeFmt = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
const dayFmt = new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

export const formatDateTime = (d: Date | string) => dateTimeFmt.format(new Date(d));
export const formatTime = (d: Date | string) => timeFmt.format(new Date(d));
export const formatDay = (d: Date | string) => dayFmt.format(new Date(d));