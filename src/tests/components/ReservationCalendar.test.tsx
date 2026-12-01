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

const base = {
  reservations: null,
  loading: false,
  error: null,
  scheduleError: null,
  onRangeChange: jest.fn(),
};

it("converts the calendar range to the API format (UTC without Z)", () => {
  const onRangeChange = jest.fn();
  render(<ReservationCalendar {...base} onRangeChange={onRangeChange} />);

  calendarProps.datesSet({
    start: new Date("2026-11-29T23:00:00Z"),
    end: new Date("2026-12-06T23:00:00Z"),
  });

  expect(onRangeChange).toHaveBeenCalledWith("2026-11-29T23:00:00", "2026-12-06T23:00:00");
});

it("shows no schedule busy slots when reservations have not loaded", () => {
  render(<ReservationCalendar {...base} />);
  expect(calendarProps.events).toEqual([]);
});

it("shows non-cancelled reservations across chargers with charger names and colors", () => {
  render(<ReservationCalendar
    {...base}
    reservations={[
      {
        id: 8,
        chargerId: 1,
        chargerName: "Charger 1",
        startTime: "2026-12-03T09:00:00",
        endTime: "2026-12-03T11:00:00",
        status: "ACTIVE",
        createdAt: "2026-12-01T10:00:00",
        cancelledAt: null,
      },
      {
        id: 9,
        chargerId: 2,
        chargerName: "Charger 2",
        startTime: "2026-12-03T12:00:00",
        endTime: "2026-12-03T13:00:00",
        status: "ACTIVE",
        createdAt: "2026-12-01T10:00:00",
        cancelledAt: null,
      },
      {
        id: 10,
        chargerId: 1,
        chargerName: "Charger 1",
        startTime: "2026-12-03T14:00:00",
        endTime: "2026-12-03T15:00:00",
        status: "CANCELLED",
        createdAt: "2026-12-01T10:00:00",
        cancelledAt: "2026-12-01T11:00:00",
      },
      {
        id: 11,
        chargerId: 1,
        chargerName: "Charger 1",
        startTime: "2026-11-29T09:00:00",
        endTime: "2026-11-29T11:00:00",
        status: "EXPIRED",
        createdAt: "2026-11-28T10:00:00",
        cancelledAt: null,
      },
    ]}
  />);

  expect(calendarProps.events).toHaveLength(3);
  expect(calendarProps.events[0]).toEqual(expect.objectContaining({
    id: "reservation-8",
    title: "Charger 1",
    classNames: ["cal-event--mine"],
  }));
  expect(calendarProps.events[1]).toEqual(expect.objectContaining({
    id: "reservation-9",
    title: "Charger 2",
    classNames: ["cal-event--mine"],
  }));
  expect(calendarProps.events[0].backgroundColor).not.toBe(calendarProps.events[1].backgroundColor);
  expect(calendarProps.events[2]).toEqual(expect.objectContaining({
    id: "reservation-11",
    title: "Charger 1",
    classNames: ["cal-event--mine"],
  }));
  expect(calendarProps.events[0].backgroundColor).toBe(calendarProps.events[2].backgroundColor);
});

it("shows an error and allows retry", () => {
  const onRetry = jest.fn();
  render(<ReservationCalendar {...base} error="HTTP error 500" onRetry={onRetry} />);
  expect(screen.getByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /try again/i }));
  expect(onRetry).toHaveBeenCalled();
});

it("shows charger availability errors and retries schedule loading", () => {
  const onScheduleRetry = jest.fn();
  render(<ReservationCalendar
    {...base}
    scheduleError="HTTP error 500"
    onScheduleRetry={onScheduleRetry}
  />);
  expect(screen.getByRole("alert")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /try again/i }));
  expect(onScheduleRetry).toHaveBeenCalled();
});

describe("planned coverage", () => {
  it("shows a loading state while reservations are loading", () => {
    const { container } = render(<ReservationCalendar {...base} loading />);
    expect(container.querySelector(".reservation-calendar")).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector(".reservation-calendar__body")).toHaveClass("reservation-calendar__body--loading");
  });

  it("refreshes calendar events when reservations load", () => {
    const { rerender } = render(<ReservationCalendar {...base} />);
    expect(calendarProps.events).toEqual([]);
    rerender(<ReservationCalendar {...base} reservations={[{
      id: 8,
      chargerId: 1,
      chargerName: "Charger 1",
      startTime: "2026-12-03T08:00:00",
      endTime: "2026-12-03T09:00:00",
      status: "ACTIVE",
      createdAt: "2026-12-01T10:00:00",
      cancelledAt: null,
    }]} />);
    expect(calendarProps.events).toHaveLength(1);
    expect(calendarProps.events[0].title).toBe("Charger 1");
  });
});