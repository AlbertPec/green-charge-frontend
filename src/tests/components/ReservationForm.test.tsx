import { fireEvent, render, screen } from "@testing-library/react";
import { ReservationForm } from "@/components/reservation/ReservationFrom";
import { ApiError } from "@/api/apiError";
import { toApiDateTime } from "@/utils/dateTime";
import type { Charger, ChargerScheduleSlot } from "@/types/charger";

const charger: Charger = { id: 1, name: "Stacja A1", location: "Galeria", powerKw: 22 };

const slotAt = (hour: number, hours: number): ChargerScheduleSlot => ({
  startTime: toApiDateTime(new Date(2026, 11, 1, hour)),
  endTime: toApiDateTime(new Date(2026, 11, 1, hour + hours)),
  mine: false,
});

const submitButton = () => screen.getByRole("button", { name: /zarezerwuj|rezerwuję/i }) as HTMLButtonElement;

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 1, 10, 7));
});
afterEach(() => jest.useRealTimers());

it("wysyła start w UTC bez Z i wybrany czas trwania", async () => {
  const onSubmit = jest.fn().mockResolvedValue(undefined);
  render(<ReservationForm charger={charger} slots={[]} onSubmit={onSubmit} />);

  fireEvent.click(screen.getByRole("button", { name: "3 h" }));
  fireEvent.click(submitButton());

  expect(await screen.findByText(/zarezerwowano/i)).toBeTruthy();
  expect(onSubmit).toHaveBeenCalledWith({
    chargerId: 1,
    startTime: toApiDateTime(new Date(2026, 11, 1, 10, 30)),
    durationHours: 3,
  });
});

it("blokuje przycisk, gdy termin koliduje z zajętym slotem", () => {
  // domyślnie 10:30 + 2 h; slot 11:00-12:00 nakłada się
  render(<ReservationForm charger={charger} slots={[slotAt(11, 1)]} onSubmit={jest.fn()} />);
  expect(screen.getByText(/koliduje/i)).toBeTruthy();
  expect(submitButton().disabled).toBe(true);
});

it("koniec jednego terminu równy początkowi drugiego nie jest kolizją", () => {
  // slot 8:30-10:30 kończy się dokładnie o starcie rezerwacji
  const slot: ChargerScheduleSlot = {
    startTime: toApiDateTime(new Date(2026, 11, 1, 8, 30)),
    endTime: toApiDateTime(new Date(2026, 11, 1, 10, 30)),
    mine: false,
  };
  render(<ReservationForm charger={charger} slots={[slot]} onSubmit={jest.fn()} />);
  expect(screen.getByText("Termin wolny")).toBeTruthy();
  expect(submitButton().disabled).toBe(false);
});

it("nie pozwala wysłać terminu z przeszłości", () => {
  render(<ReservationForm charger={charger} slots={[]} onSubmit={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Data"), { target: { value: "2026-11-30" } });
  expect(screen.getByText(/w przeszłości/i)).toBeTruthy();
  expect(submitButton().disabled).toBe(true);
});

it("pokazuje czytelny komunikat po błędzie 409 z serwera", async () => {
  const onSubmit = jest
    .fn()
    .mockRejectedValue(new ApiError(409, "RESERVATION_OVERLAP", "The charger is already reserved"));
  render(<ReservationForm charger={charger} slots={[]} onSubmit={onSubmit} />);

  fireEvent.click(submitButton());

  expect((await screen.findByRole("alert")).textContent).toMatch(/już zajęty/i);
});

it("jest zablokowany bez wybranej ładowarki", () => {
  render(<ReservationForm charger={null} slots={null} onSubmit={jest.fn()} />);
  expect(screen.getByText(/najpierw wybierz ładowarkę/i)).toBeTruthy();
  expect(submitButton().disabled).toBe(true);
});