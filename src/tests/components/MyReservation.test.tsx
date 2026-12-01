import { fireEvent, render, screen } from "@testing-library/react";
import { MyReservations } from "@/components/reservation/MyReservations";
import { ApiError } from "@/api/apiError";
import { toApiDateTime } from "@/utils/dateTime";
import type { Reservation } from "@/types/charger";

const at = (day: number, hour: number) => new Date(2026, 11, day, hour);
const now = at(1, 12);

const make = (id: number, startH: number, endH: number, status: "ACTIVE" | "CANCELLED" = "ACTIVE"): Reservation => ({
  id,
  chargerId: 1,
  chargerName: `Station ${id}`,
  startTime: toApiDateTime(at(1, startH)),
  endTime: toApiDateTime(at(1, endH)),
  status,
  createdAt: toApiDateTime(at(1, 8)),
  cancelledAt: status === "CANCELLED" ? toApiDateTime(at(1, 9)) : null,
});

const base = { loading: false, error: null, onCancel: jest.fn(), now };

const open = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

it("shows upcoming reservations and tab counts by default", () => {
  render(<MyReservations {...base} reservations={[make(1, 14, 16), make(2, 8, 10), make(3, 14, 16, "CANCELLED")]} />);
  expect(screen.getByText(/station 1/i)).toBeTruthy();
  expect(screen.queryByText(/station 2/i)).toBeNull();
  expect(screen.getByRole("button", { name: "Past (1)" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Cancelled (1)" })).toBeTruthy();
});

it("switches tabs", () => {
  render(<MyReservations {...base} reservations={[make(1, 14, 16), make(2, 8, 10)]} />);
  open(/past/i);
  expect(screen.getByText(/station 2/i)).toBeTruthy();
  expect(screen.queryByText(/station 1/i)).toBeNull();
});

it("expands reservation details when clicked", () => {
  render(<MyReservations {...base} reservations={[make(1, 14, 16)]} />);
  expect(screen.queryByText("Created")).toBeNull();
  open(/station 1/i);
  expect(screen.getByText("Created")).toBeTruthy();
});

it("cancels a reservation after confirmation", async () => {
  const onCancel = jest.fn().mockResolvedValue(undefined);
  render(<MyReservations {...base} onCancel={onCancel} reservations={[make(1, 14, 16)]} />);

  open(/station 1/i);
  open(/cancel reservation/i);
  expect(onCancel).not.toHaveBeenCalled();

  open(/yes, cancel/i);
  await screen.findByText(/station 1/i);
  expect(onCancel).toHaveBeenCalledWith(1);
});

it("allows cancellation to be dismissed", () => {
  const onCancel = jest.fn();
  render(<MyReservations {...base} onCancel={onCancel} reservations={[make(1, 14, 16)]} />);
  open(/station 1/i);
  open(/cancel reservation/i);
  open(/^no$/i);
  expect(onCancel).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /cancel reservation/i })).toBeTruthy();
});

it("does not show cancellation for a reservation that is in progress", () => {
  render(<MyReservations {...base} reservations={[make(1, 11, 13)]} />);
  expect(screen.getByText("In progress")).toBeTruthy();
  open(/station 1/i);
  expect(screen.queryByRole("button", { name: /cancel reservation/i })).toBeNull();
  expect(screen.getByText(/already started/i)).toBeTruthy();
});

it("shows a clear error when cancellation fails", async () => {
  const onCancel = jest
    .fn()
    .mockRejectedValue(new ApiError(409, "RESERVATION_NOT_CANCELLABLE", "not cancellable"));
  render(<MyReservations {...base} onCancel={onCancel} reservations={[make(1, 14, 16)]} />);

  open(/station 1/i);
  open(/cancel reservation/i);
  open(/yes, cancel/i);

  expect((await screen.findByRole("alert")).textContent).toMatch(/already started/i);
});

it("handles loading, retryable error, and empty-tab states", () => {
  const onRetry = jest.fn();
  const { rerender } = render(<MyReservations {...base} reservations={null} loading />);
  expect(screen.getByRole("status")).toBeTruthy();

  rerender(<MyReservations {...base} reservations={null} error="HTTP error 500" onRetry={onRetry} />);
  fireEvent.click(screen.getByRole("button", { name: /try again/i }));
  expect(onRetry).toHaveBeenCalled();

  rerender(<MyReservations {...base} reservations={[]} />);
  expect(screen.getByText(/no upcoming reservations/i)).toBeTruthy();
});