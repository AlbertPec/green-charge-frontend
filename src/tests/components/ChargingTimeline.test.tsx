import { render, screen } from "@testing-library/react";
import { ChargingTimeline } from "@/components/charging/ChargingTimeline";

describe("planned ChargingTimeline coverage", () => {
  test("renders no timeline for an empty interval list", () => {
    const { container } = render(<ChargingTimeline intervals={[]} />);
    expect(container.firstChild).toBeNull();
  });

  test("renders time ticks, day boundaries, and the interval legend", () => {
    const intervals = [
      { from: "2026-12-01T08:00:00", to: "2026-12-01T08:30:00", cleanEnergyPercentage: 30 },
      { from: "2026-12-01T08:30:00", to: "2026-12-01T09:00:00", cleanEnergyPercentage: 50 },
      { from: "2026-12-02T00:00:00", to: "2026-12-02T00:30:00", cleanEnergyPercentage: 70 },
    ];
    const { container } = render(<ChargingTimeline intervals={intervals} />);
    expect(screen.getByRole("img", { name: /clean energy share over the next 48 hours/i })).toBeTruthy();
    expect(container.querySelectorAll(".tl__bar")).toHaveLength(3);
    expect(container.querySelectorAll(".tl__tick").length).toBeGreaterThan(0);
    expect(container.querySelectorAll(".tl__legend .tl__swatch")).toHaveLength(5);
    expect(screen.getByText("Each bar represents a 30-minute interval")).toBeTruthy();
  });

  test("dims timeline bars outside the selected charging window", () => {
    const intervals = [
      { from: "2026-12-01T08:00:00", to: "2026-12-01T08:30:00", cleanEnergyPercentage: 30 },
      { from: "2026-12-01T09:00:00", to: "2026-12-01T09:30:00", cleanEnergyPercentage: 70 },
    ];
    const { container } = render(
      <ChargingTimeline
        intervals={intervals}
        windowStart="2026-12-01T09:00:00"
        windowEnd="2026-12-01T09:30:00"
      />,
    );
    const bars = container.querySelectorAll(".tl__bar");
    expect(bars[0]).toHaveClass("tl__bar--dim");
    expect(bars[1]).not.toHaveClass("tl__bar--dim");
  });

  test("draws the recommended charging-window frame", () => {
    const intervals = [
      { from: "2026-12-01T08:00:00", to: "2026-12-01T08:30:00", cleanEnergyPercentage: 30 },
      { from: "2026-12-01T09:00:00", to: "2026-12-01T09:30:00", cleanEnergyPercentage: 70 },
    ];
    const { container } = render(
      <ChargingTimeline
        intervals={intervals}
        windowStart="2026-12-01T08:30:00"
        windowEnd="2026-12-01T09:00:00"
      />,
    );
    expect(container.querySelector(".tl__frame")).toBeTruthy();
    expect(screen.getByRole("img").getAttribute("aria-label")).toMatch(/best window/i);
  });
});
