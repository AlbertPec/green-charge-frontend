import { fireEvent, render, screen } from "@testing-library/react";
import { ChargerList } from "@/components/reservation/ChargerList";
import { toApiDateTime } from "@/utils/dateTime";
import type { Charger } from "@/types/charger";

const chargers: Charger[] = [
  { id: 1, name: "Station A1", location: "Gallery", powerKw: 22 },
  { id: 2, name: "Station B2", location: "Riverside", powerKw: 50 },
];
const base = { loading: false, error: null, selectedId: null, onSelect: jest.fn() };

it("shows the charger name, location, and power", () => {
  render(<ChargerList {...base} chargers={chargers} />);
  expect(screen.getByText("Gallery · 22 kW")).toBeTruthy();
  expect(screen.getByText("Riverside · 50 kW")).toBeTruthy();
});

it("calls onSelect with the clicked charger", () => {
  const onSelect = jest.fn();
  render(<ChargerList {...base} chargers={chargers} onSelect={onSelect} />);
  fireEvent.click(screen.getByRole("button", { name: /station b2/i }));
  expect(onSelect).toHaveBeenCalledWith(chargers[1]);
});

it("marks the selected card with aria-pressed", () => {
  render(<ChargerList {...base} chargers={chargers} selectedId={1} />);
  expect(screen.getByRole("button", { name: /station a1/i }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: /station b2/i }).getAttribute("aria-pressed")).toBe("false");
});

it("shows status only for the selected charger", () => {
  const now = new Date(2026, 11, 1, 12);
  const slots = [{
    startTime: toApiDateTime(new Date(2026, 11, 1, 11)),
    endTime: toApiDateTime(new Date(2026, 11, 1, 14)),
    mine: false,
  }];
  render(<ChargerList {...base} chargers={chargers} selectedId={1} selectedSlots={slots} now={now} />);
  expect(screen.getAllByText(/busy until/i)).toHaveLength(1);
});

it("hides status when today's data is unavailable (selectedSlots = null)", () => {
  render(<ChargerList {...base} chargers={chargers} selectedId={1} selectedSlots={null} />);
  expect(screen.queryByText(/available now|busy until/i)).toBeNull();
});

it("handles loading, error, and empty-list states", () => {
  const { rerender } = render(<ChargerList {...base} chargers={null} loading />);
  expect(screen.getByRole("status")).toBeTruthy();
  rerender(<ChargerList {...base} chargers={null} error="HTTP error 500" />);
  expect(screen.getByRole("alert")).toBeTruthy();
  rerender(<ChargerList {...base} chargers={[]} />);
  expect(screen.getByText(/no chargers available/i)).toBeTruthy();
});

describe("planned coverage", () => {
  it("calls onRetry when the charger-list retry button is clicked", () => {
    const onRetry = jest.fn();
    render(<ChargerList {...base} chargers={null} error="HTTP error 500" onRetry={onRetry} />);
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("shows free-now status for a selected charger with no current slot", () => {
    render(<ChargerList {...base} chargers={chargers} selectedId={1} selectedSlots={[]} now={new Date(2026, 11, 1, 12)} />);
    expect(screen.getAllByText("Available now")).toHaveLength(1);
  });

  it("shows busy-until status for a selected charger", () => {
    const now = new Date(2026, 11, 1, 12);
    const slots = [
      { startTime: toApiDateTime(new Date(2026, 11, 1, 11)), endTime: toApiDateTime(new Date(2026, 11, 1, 13)), mine: false },
      { startTime: toApiDateTime(new Date(2026, 11, 1, 13)), endTime: toApiDateTime(new Date(2026, 11, 1, 14)), mine: false },
    ];
    render(<ChargerList {...base} chargers={chargers} selectedId={1} selectedSlots={slots} now={now} />);
    expect(screen.getByText(/busy until 14:00/i)).toBeTruthy();
  });
});