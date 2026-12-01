import { fireEvent, render, screen } from "@testing-library/react";
import { ReservationCalendar } from "@/components/reservation/ReservationCalendar";

let calendarProps: any;

jest.mock("@fullcalendar/react", () => ({
  __esModule: true,
  default: (props: any) => {
    calendarProps = props;
    return <div data-testid="calendar" />;
  },
}));
jest.mock("@fullcalendar/timegrid", () => ({ __esModule: true, default: {} }));
jest.mock("@fullcalendar/core/locales/pl", () => ({ __esModule: true, default: {} }));

const base = { slots: null, loading: false, error: null, hasCharger: true, onRangeChange: jest.fn() };

it("zamienia zakres kalendarza na format API (UTC bez Z)", () => {
  const onRangeChange = jest.fn();
  render(<ReservationCalendar {...base} onRangeChange={onRangeChange} />);

  calendarProps.datesSet({
    start: new Date("2026-11-29T23:00:00Z"),
    end: new Date("2026-12-06T23:00:00Z"),
  });

  expect(onRangeChange).toHaveBeenCalledWith("2026-11-29T23:00:00", "2026-12-06T23:00:00");
});

it("przekazuje do kalendarza zdarzenia ze slotów", () => {
  const slots = [{ startTime: "2026-12-02T09:00:00", endTime: "2026-12-02T11:00:00", mine: true }];
  render(<ReservationCalendar {...base} slots={slots} />);
  expect(calendarProps.events).toHaveLength(1);
  expect(calendarProps.events[0].title).toBe("Twoja rezerwacja");
});

it("pokazuje podpowiedź, gdy nie wybrano ładowarki", () => {
  render(<ReservationCalendar {...base} hasCharger={false} />);
  expect(screen.getByText(/wybierz ładowarkę/i)).toBeTruthy();
});

it("pokazuje błąd i pozwala spróbować ponownie", () => {
  const onRetry = jest.fn();
  render(<ReservationCalendar {...base} error="HTTP error 500" onRetry={onRetry} />);
  expect(screen.getByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /spróbuj ponownie/i }));
  expect(onRetry).toHaveBeenCalled();
});