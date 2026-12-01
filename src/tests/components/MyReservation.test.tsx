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
  chargerName: `Stacja ${id}`,
  startTime: toApiDateTime(at(1, startH)),
  endTime: toApiDateTime(at(1, endH)),
  status,
  createdAt: toApiDateTime(at(1, 8)),
  cancelledAt: status === "CANCELLED" ? toApiDateTime(at(1, 9)) : null,
});

const base = { loading: false, error: null, onCancel: jest.fn(), now };

const open = (name: RegExp) => fireEvent.click(screen.getByRole("button", { name }));

it("domyślnie pokazuje nadchodzące i liczniki w zakładkach", () => {
  render(<MyReservations {...base} reservations={[make(1, 14, 16), make(2, 8, 10), make(3, 14, 16, "CANCELLED")]} />);
  expect(screen.getByText(/stacja 1/i)).toBeTruthy();
  expect(screen.queryByText(/stacja 2/i)).toBeNull();
  expect(screen.getByRole("button", { name: "Minione (1)" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Anulowane (1)" })).toBeTruthy();
});

it("przełącza zakładki", () => {
  render(<MyReservations {...base} reservations={[make(1, 14, 16), make(2, 8, 10)]} />);
  open(/minione/i);
  expect(screen.getByText(/stacja 2/i)).toBeTruthy();
  expect(screen.queryByText(/stacja 1/i)).toBeNull();
});

it("rozwija szczegóły po kliknięciu", () => {
  render(<MyReservations {...base} reservations={[make(1, 14, 16)]} />);
  expect(screen.queryByText("Utworzono")).toBeNull();
  open(/stacja 1/i);
  expect(screen.getByText("Utworzono")).toBeTruthy();
});

it("anuluje po potwierdzeniu", async () => {
  const onCancel = jest.fn().mockResolvedValue(undefined);
  render(<MyReservations {...base} onCancel={onCancel} reservations={[make(1, 14, 16)]} />);

  open(/stacja 1/i);
  open(/anuluj rezerwację/i);
  expect(onCancel).not.toHaveBeenCalled();

  open(/tak, anuluj/i);
  await screen.findByText(/stacja 1/i);
  expect(onCancel).toHaveBeenCalledWith(1);
});

it("pozwala się rozmyślić po kliknięciu anuluj", () => {
  const onCancel = jest.fn();
  render(<MyReservations {...base} onCancel={onCancel} reservations={[make(1, 14, 16)]} />);
  open(/stacja 1/i);
  open(/anuluj rezerwację/i);
  open(/^nie$/i);
  expect(onCancel).not.toHaveBeenCalled();
  expect(screen.getByRole("button", { name: /anuluj rezerwację/i })).toBeTruthy();
});

it("nie pokazuje anulowania dla rezerwacji, która już trwa", () => {
  render(<MyReservations {...base} reservations={[make(1, 11, 13)]} />);
  expect(screen.getByText("Trwa")).toBeTruthy();
  open(/stacja 1/i);
  expect(screen.queryByRole("button", { name: /anuluj rezerwację/i })).toBeNull();
  expect(screen.getByText(/już się rozpoczęła/i)).toBeTruthy();
});

it("pokazuje czytelny błąd, gdy anulowanie się nie uda", async () => {
  const onCancel = jest
    .fn()
    .mockRejectedValue(new ApiError(409, "RESERVATION_NOT_CANCELLABLE", "not cancellable"));
  render(<MyReservations {...base} onCancel={onCancel} reservations={[make(1, 14, 16)]} />);

  open(/stacja 1/i);
  open(/anuluj rezerwację/i);
  open(/tak, anuluj/i);

  expect((await screen.findByRole("alert")).textContent).toMatch(/już się rozpoczęła/i);
});

it("obsługuje stany: ładowanie, błąd z ponowieniem, pusta zakładka", () => {
  const onRetry = jest.fn();
  const { rerender } = render(<MyReservations {...base} reservations={null} loading />);
  expect(screen.getByRole("status")).toBeTruthy();

  rerender(<MyReservations {...base} reservations={null} error="HTTP error 500" onRetry={onRetry} />);
  fireEvent.click(screen.getByRole("button", { name: /spróbuj ponownie/i }));
  expect(onRetry).toHaveBeenCalled();

  rerender(<MyReservations {...base} reservations={[]} />);
  expect(screen.getByText(/nie masz nadchodzących rezerwacji/i)).toBeTruthy();
});