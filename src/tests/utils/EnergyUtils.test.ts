import type { CleanEnergyInterval } from "@/types/energy";
import {
  averageShare,
  axisTicks,
  buildTimeline,
  shareColor,
  toPercent,
} from "@/utils/energy/chargingTimeline";

describe("energy utilities", () => {
  test("chargingTimeline builds a model for interval boundaries and gaps", () => {
    const intervals: CleanEnergyInterval[] = [
      { from: "2026-12-01T14:00:00", to: "2026-12-01T16:00:00", cleanEnergyPercentage: 40 },
      { from: "2026-12-01T10:00:00", to: "2026-12-01T12:00:00", cleanEnergyPercentage: 20 },
      { from: "2026-12-01T13:00:00", to: "2026-12-01T13:30:00", cleanEnergyPercentage: 70 },
    ];

    const model = buildTimeline(intervals);

    expect(model).not.toBeNull();
    expect(model?.slots.map((slot) => slot.share)).toEqual([20, 70, 40]);
    expect(model?.startMs).toBe(new Date("2026-12-01T10:00:00Z").getTime());
    expect(model?.endMs).toBe(new Date("2026-12-01T16:00:00Z").getTime());

    expect(buildTimeline([{ from: "bad", to: "also-bad", cleanEnergyPercentage: 50 }])).toBeNull();
  });

  test("chargingTimeline calculates percentage positions and axis ticks", () => {
    const start = new Date(2026, 11, 1, 0).getTime();
    const end = new Date(2026, 11, 1, 30).getTime();

    expect(toPercent(start, start, end)).toBe(0);
    expect(toPercent(start + (end - start) / 2, start, end)).toBe(50);
    expect(toPercent(end, start, end)).toBe(100);
    expect(toPercent(start - 1000, start, end)).toBe(0);
    expect(toPercent(end + 1000, start, end)).toBe(100);

    const ticks = axisTicks(start, end);
    expect(ticks.length).toBeGreaterThan(0);
    for (const tick of ticks) {
      expect(tick.getHours() % 6).toBe(0);
      expect(tick.getMinutes()).toBe(0);
    }
  });

  test("averageShare handles empty and populated interval lists", () => {
    expect(averageShare([])).toBeNull();
    expect(averageShare([
      { from: "2026-12-01T10:00:00", to: "2026-12-01T11:00:00", cleanEnergyPercentage: 10 },
      { from: "2026-12-01T11:00:00", to: "2026-12-01T12:00:00", cleanEnergyPercentage: 30 },
    ])).toBe(20);
  });

  test("shareColor maps clean-energy percentages to the expected colors", () => {
    expect(shareColor(20)).toBe("hsl(12, 55%, 52%)");
    expect(shareColor(55)).toBe("hsl(76, 55%, 52%)");
    expect(shareColor(90)).toBe("hsl(140, 55%, 52%)");
    expect(shareColor(0)).toBe("hsl(12, 55%, 52%)");
    expect(shareColor(100)).toBe("hsl(140, 55%, 52%)");
  });
});
