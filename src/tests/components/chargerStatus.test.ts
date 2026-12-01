import { getAvailability } from "@/utils/chargerStatus";
import { toApiDateTime } from "@/utils/dateTime";

const slot = (sh: number, eh: number) => ({
  startTime: toApiDateTime(new Date(2026, 11, 1, sh)),
  endTime: toApiDateTime(new Date(2026, 11, 1, eh)),
  mine: false,
});
const at = (h: number) => new Date(2026, 11, 1, h);

it("wolna, gdy brak slotów", () => {
  expect(getAvailability([], at(12))).toEqual({ state: "free" });
});

it("zajęta do końca slotu, który trwa teraz", () => {
  expect(getAvailability([slot(11, 14)], at(12))).toEqual({ state: "busy", until: at(14) });
});

it("łączy stykające się sloty w jeden ciąg", () => {
  expect(getAvailability([slot(14, 16), slot(11, 14)], at(12))).toEqual({ state: "busy", until: at(16) });
});

it("nie łączy slotów oddzielonych przerwą", () => {
  expect(getAvailability([slot(11, 14), slot(15, 17)], at(12))).toEqual({ state: "busy", until: at(14) });
});

it("koniec slotu jest wolny (przedział półotwarty)", () => {
  expect(getAvailability([slot(11, 14)], at(14))).toEqual({ state: "free" });
});