import { fireEvent, render, screen } from "@testing-library/react";
import { ChargerList } from "@/components/reservation/ChargerList";
import { toApiDateTime } from "@/utils/dateTime";
import type { Charger } from "@/types/charger";

const chargers: Charger[] = [
  { id: 1, name: "Stacja A1", location: "Galeria", powerKw: 22 },
  { id: 2, name: "Stacja B2", location: "Zabłocie", powerKw: 50 },
];
const base = { loading: false, error: null, selectedId: null, onSelect: jest.fn() };

it("pokazuje nazwę, lokalizację i moc", () => {
  render(<ChargerList {...base} chargers={chargers} />);
  expect(screen.getByText("Galeria · 22 kW")).toBeTruthy();
  expect(screen.getByText("Zabłocie · 50 kW")).toBeTruthy();
});

it("wywołuje onSelect z klikniętą ładowarką", () => {
  const onSelect = jest.fn();
  render(<ChargerList {...base} chargers={chargers} onSelect={onSelect} />);
  fireEvent.click(screen.getByRole("button", { name: /stacja b2/i }));
  expect(onSelect).toHaveBeenCalledWith(chargers[1]);
});

it("oznacza wybraną kartę przez aria-pressed", () => {
  render(<ChargerList {...base} chargers={chargers} selectedId={1} />);
  expect(screen.getByRole("button", { name: /stacja a1/i }).getAttribute("aria-pressed")).toBe("true");
  expect(screen.getByRole("button", { name: /stacja b2/i }).getAttribute("aria-pressed")).toBe("false");
});

it("pokazuje status tylko wybranej ładowarki", () => {
  const now = new Date(2026, 11, 1, 12);
  const slots = [{
    startTime: toApiDateTime(new Date(2026, 11, 1, 11)),
    endTime: toApiDateTime(new Date(2026, 11, 1, 14)),
    mine: false,
  }];
  render(<ChargerList {...base} chargers={chargers} selectedId={1} selectedSlots={slots} now={now} />);
  expect(screen.getAllByText(/zajęta do/i)).toHaveLength(1);
});

it("ukrywa status, gdy nie ma danych o dzisiejszym dniu (selectedSlots = null)", () => {
  render(<ChargerList {...base} chargers={chargers} selectedId={1} selectedSlots={null} />);
  expect(screen.queryByText(/wolna teraz|zajęta do/i)).toBeNull();
});

it("obsługuje stany: ładowanie, błąd, pusta lista", () => {
  const { rerender } = render(<ChargerList {...base} chargers={null} loading />);
  expect(screen.getByRole("status")).toBeTruthy();
  rerender(<ChargerList {...base} chargers={null} error="HTTP error 500" />);
  expect(screen.getByRole("alert")).toBeTruthy();
  rerender(<ChargerList {...base} chargers={[]} />);
  expect(screen.getByText(/brak dostępnych ładowarek/i)).toBeTruthy();
});