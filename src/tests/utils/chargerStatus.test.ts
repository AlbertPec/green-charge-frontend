import { getAvailability } from "@/utils/reservation/chargerStatus";
import { toApiDateTime } from "@/utils/dateTime";

const slot = (sh: number, eh: number) => ({
  startTime: toApiDateTime(new Date(2026, 11, 1, sh)),
  endTime: toApiDateTime(new Date(2026, 11, 1, eh)),
  mine: false,
});
const at = (h: number) => new Date(2026, 11, 1, h);

it("is available when there are no slots", () => {
  expect(getAvailability([], at(12))).toEqual({ state: "free" });
});

it("is busy until the end of the current slot", () => {
  expect(getAvailability([slot(11, 14)], at(12))).toEqual({ state: "busy", until: at(14) });
});

it("combines adjacent slots into one continuous interval", () => {
  expect(getAvailability([slot(14, 16), slot(11, 14)], at(12))).toEqual({ state: "busy", until: at(16) });
});

it("does not combine slots separated by a gap", () => {
  expect(getAvailability([slot(11, 14), slot(15, 17)], at(12))).toEqual({ state: "busy", until: at(14) });
});

it("is available at the end of a slot (half-open interval)", () => {
  expect(getAvailability([slot(11, 14)], at(14))).toEqual({ state: "free" });
});