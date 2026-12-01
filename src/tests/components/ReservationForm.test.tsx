import { fireEvent, render, screen } from "@testing-library/react";
import { ReservationForm } from "@/components/reservation/ReservationFrom";
import { ApiError } from "@/api/apiError";
import { toApiDateTime } from "@/utils/dateTime";
import type { Charger, ChargerScheduleSlot } from "@/types/charger";

const charger: Charger = { id: 1, name: "Station A1", location: "Gallery", powerKw: 22 };

const slotAt = (hour: number, hours: number): ChargerScheduleSlot => ({
  startTime: toApiDateTime(new Date(2026, 11, 1, hour)),
  endTime: toApiDateTime(new Date(2026, 11, 1, hour + hours)),
  mine: false,
});

const submitButton = () => screen.getByRole("button", { name: /reserve|reserving/i }) as HTMLButtonElement;

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 1, 10, 7));
});
afterEach(() => jest.useRealTimers());

it("submits a UTC start without Z and the selected duration", async () => {
  const onSubmit = jest.fn().mockResolvedValue(undefined);
  render(<ReservationForm charger={charger} slots={[]} onSubmit={onSubmit} />);

  fireEvent.click(screen.getByRole("button", { name: "3 h" }));
  fireEvent.click(submitButton());

  expect(await screen.findByText(/reserved:/i)).toBeTruthy();
  expect(onSubmit).toHaveBeenCalledWith({
    chargerId: 1,
    startTime: toApiDateTime(new Date(2026, 11, 1, 10, 30)),
    durationHours: 3,
  });
});

it("disables submit when the time conflicts with a busy slot", () => {
  // The default 10:30 start plus 2 hours overlaps the 11:00-12:00 slot.
  render(<ReservationForm charger={charger} slots={[slotAt(11, 1)]} onSubmit={jest.fn()} />);
  expect(screen.getByText(/conflicts/i)).toBeTruthy();
  expect(submitButton().disabled).toBe(true);
});

it("does not count a slot ending at the reservation start as a conflict", () => {
  // The 8:30-10:30 slot ends exactly when the reservation starts.
  const slot: ChargerScheduleSlot = {
    startTime: toApiDateTime(new Date(2026, 11, 1, 8, 30)),
    endTime: toApiDateTime(new Date(2026, 11, 1, 10, 30)),
    mine: false,
  };
  render(<ReservationForm charger={charger} slots={[slot]} onSubmit={jest.fn()} />);
  expect(screen.getByText("Time slot available")).toBeTruthy();
  expect(submitButton().disabled).toBe(false);
});

it("does not allow a reservation to be submitted in the past", () => {
  render(<ReservationForm charger={charger} slots={[]} onSubmit={jest.fn()} />);
  fireEvent.change(screen.getByLabelText("Date"), { target: { value: "2026-11-30" } });
  expect(screen.getByText(/cannot start in the past/i)).toBeTruthy();
  expect(submitButton().disabled).toBe(true);
});

it("shows a clear message for a server 409 error", async () => {
  const onSubmit = jest
    .fn()
    .mockRejectedValue(new ApiError(409, "RESERVATION_OVERLAP", "The charger is already reserved"));
  render(<ReservationForm charger={charger} slots={[]} onSubmit={onSubmit} />);

  fireEvent.click(submitButton());

  expect((await screen.findByRole("alert")).textContent).toMatch(/already taken/i);
});

it("is disabled when no charger is selected", () => {
  render(<ReservationForm charger={null} slots={null} onSubmit={jest.fn()} />);
  expect(screen.getByText(/select a charger first/i)).toBeTruthy();
  expect(submitButton().disabled).toBe(true);
});