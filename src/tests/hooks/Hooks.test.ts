import { act, renderHook, waitFor } from "@testing-library/react";
import { ApiError } from "@/api/apiError";
import {
  cancelReservation,
  createReservation,
  getChargerSchedule,
  getChargers,
  getReservations,
} from "@/api/chargerApi";
import {
  getAverageEnergySources,
  getChargingRecommendation,
  getForecast,
} from "@/api/energyAnalysisApi";
import { useAverageEnergySources } from "@/hooks/useAverageEnergySources";
import { useChargerSchedule } from "@/hooks/useChargerSchedule";
import { useChargers } from "@/hooks/useChargers";
import { useChargingRecommendation } from "@/hooks/useChargingRecommendation";
import { useCleanEnergyForecast } from "@/hooks/useCleanEnergyForecast";
import { useReservationActions } from "@/hooks/useReservationActions";
import { useReservations } from "@/hooks/useReservations";
import type {
  Charger,
  ChargerScheduleSlot,
  CreateReservationRequest,
  Reservation,
} from "@/types/charger";
import type {
  ChargingRecommendation,
  CleanEnergyInterval,
  EnergyMix,
  ForecastResponse,
} from "@/types/energy";

jest.mock("@/api/chargerApi", () => ({
  cancelReservation: jest.fn(),
  createReservation: jest.fn(),
  getChargerSchedule: jest.fn(),
  getChargers: jest.fn(),
  getReservations: jest.fn(),
}));

jest.mock("@/api/energyAnalysisApi", () => ({
  getAverageEnergySources: jest.fn(),
  getChargingRecommendation: jest.fn(),
  getForecast: jest.fn(),
}));

const mockGetChargers = jest.mocked(getChargers);
const mockGetSchedule = jest.mocked(getChargerSchedule);
const mockGetReservations = jest.mocked(getReservations);
const mockCreateReservation = jest.mocked(createReservation);
const mockCancelReservation = jest.mocked(cancelReservation);
const mockGetForecast = jest.mocked(getForecast);
const mockGetAverageEnergySources = jest.mocked(getAverageEnergySources);
const mockGetRecommendation = jest.mocked(getChargingRecommendation);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const charger: Charger = {
  id: 1,
  name: "North charger",
  location: "North car park",
  powerKw: 22,
};

const interval: CleanEnergyInterval = {
  from: "2026-12-02T10:00:00",
  to: "2026-12-02T10:30:00",
  cleanEnergyPercentage: 60,
};

const mix: EnergyMix = {
  today: { date: "2026-12-01", avgFuelShare: [], cleanEnergyPercentage: 50 },
  tomorrow: { date: "2026-12-02", avgFuelShare: [], cleanEnergyPercentage: 55 },
  afterTomorrow: { date: "2026-12-03", avgFuelShare: [], cleanEnergyPercentage: 58 },
};

const recommendation: ChargingRecommendation = {
  windowDateTimeStart: "2026-12-02T10:00:00",
  windowDateTimeEnd: "2026-12-02T12:00:00",
  avgCleanEnergyPercentage: 70,
};

function reservation(id: number): Reservation {
  return {
    id,
    chargerId: 1,
    chargerName: charger.name,
    startTime: interval.from,
    endTime: interval.to,
    status: "ACTIVE",
    createdAt: "2026-12-01T08:00:00",
    cancelledAt: null,
  };
}

beforeEach(() => {
  jest.resetAllMocks();
});

describe("useChargers", () => {
  test("loads charger data and clears its loading state", async () => {
    mockGetChargers.mockResolvedValueOnce([charger]);
    const { result } = renderHook(() => useChargers());

    expect(result.current).toMatchObject({ data: null, loading: true, error: null });
    await waitFor(() => expect(result.current).toMatchObject({
      data: [charger],
      loading: false,
      error: null,
    }));
    expect(mockGetChargers).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  test("reports a failed charger request", async () => {
    mockGetChargers.mockRejectedValueOnce(new ApiError(503, null, "Unavailable"));
    const { result } = renderHook(() => useChargers());

    await waitFor(() => expect(result.current.error)
      .toBe("The server is temporarily unavailable. Please try again shortly."));
    expect(result.current.data).toBeNull();
    expect(result.current.loading).toBe(false);
  });

  test("aborts its request when unmounted", async () => {
    const pending = deferred<Charger[]>();
    mockGetChargers.mockReturnValueOnce(pending.promise);
    const { unmount } = renderHook(() => useChargers());
    const signal = mockGetChargers.mock.calls[0][0]!;

    unmount();
    expect(signal.aborted).toBe(true);
    await act(async () => {
      pending.reject(new Error("request aborted"));
      await pending.promise.catch(() => undefined);
    });
  });
});

describe("useCleanEnergyForecast", () => {
  test("loads forecast intervals", async () => {
    mockGetForecast.mockResolvedValueOnce({ forecast: [interval] });
    const { result, rerender } = renderHook(() => useCleanEnergyForecast());

    await waitFor(() => expect(result.current).toMatchObject({
      data: [interval],
      loading: false,
      error: null,
    }));
    rerender();
    expect(mockGetForecast).toHaveBeenCalledTimes(1);
  });

  test("defaults a missing forecast to an empty list", async () => {
    mockGetForecast.mockResolvedValueOnce({} as ForecastResponse);
    const { result: emptyResult } = renderHook(() => useCleanEnergyForecast());
    await waitFor(() => expect(emptyResult.current.data).toEqual([]));
    expect(emptyResult.current.loading).toBe(false);
  });

  test("aborts the forecast request on cleanup", () => {
    mockGetForecast.mockReturnValueOnce(new Promise<ForecastResponse>(() => undefined));
    const { unmount } = renderHook(() => useCleanEnergyForecast());
    const signal = mockGetForecast.mock.calls[0][0]!;

    unmount();
    expect(signal.aborted).toBe(true);
  });
});

describe("useAverageEnergySources", () => {
  test("loads energy mix data", async () => {
    mockGetAverageEnergySources.mockResolvedValueOnce(mix);
    const { result } = renderHook(() => useAverageEnergySources());

    await waitFor(() => expect(result.current).toMatchObject({
      data: mix,
      loading: false,
      error: null,
    }));
    expect(mockGetAverageEnergySources).toHaveBeenCalledWith(expect.any(AbortSignal));
  });

  test("reports energy mix errors", async () => {
    mockGetAverageEnergySources.mockRejectedValueOnce(new TypeError("network down"));
    const { result } = renderHook(() => useAverageEnergySources());

    await waitFor(() => expect(result.current.error)
      .toBe("Could not connect to the server. Check your internet connection."));
    expect(result.current.loading).toBe(false);
  });
});

describe("useChargingRecommendation", () => {
  test("manages pending and successful recommendation requests", async () => {
    const pending = deferred<ChargingRecommendation>();
    mockGetRecommendation.mockReturnValueOnce(pending.promise);
    const { result } = renderHook(() => useChargingRecommendation());

    expect(result.current.loading).toBe(false);
    let request!: Promise<void>;
    act(() => {
      request = result.current.requestRecommendation(3);
    });
    expect(result.current.loading).toBe(true);
    expect(result.current.error).toBeNull();
    expect(mockGetRecommendation).toHaveBeenCalledWith(3);

    await act(async () => {
      pending.resolve(recommendation);
      await request;
    });
    expect(result.current).toMatchObject({
      result: recommendation,
      loading: false,
      error: null,
    });
  });

  test("clears prior errors before a request and reports request failures", async () => {
    mockGetRecommendation
      .mockRejectedValueOnce(new Error("failed"))
      .mockResolvedValueOnce(recommendation);
    const { result } = renderHook(() => useChargingRecommendation());

    await act(async () => {
      await result.current.requestRecommendation(2);
    });
    expect(result.current.error).toBe("Something went wrong. Please try again.");
    expect(result.current.loading).toBe(false);

    await act(async () => {
      await result.current.requestRecommendation(4);
    });
    expect(result.current.error).toBeNull();
    expect(result.current.result).toEqual(recommendation);
  });
});

describe("useReservations", () => {
  test("refetches data and ignores a late result from an aborted request", async () => {
    const firstRequest = deferred<Reservation[]>();
    const secondRequest = deferred<Reservation[]>();
    mockGetReservations
      .mockReturnValueOnce(firstRequest.promise)
      .mockReturnValueOnce(secondRequest.promise);
    const { result } = renderHook(() => useReservations());
    const firstSignal = mockGetReservations.mock.calls[0][0]!;

    act(() => result.current.refetch());
    await waitFor(() => expect(mockGetReservations).toHaveBeenCalledTimes(2));
    const secondSignal = mockGetReservations.mock.calls[1][0]!;
    expect(firstSignal.aborted).toBe(true);
    expect(secondSignal.aborted).toBe(false);

    const fresh = reservation(2);
    await act(async () => {
      secondRequest.resolve([fresh]);
      await secondRequest.promise;
    });
    expect(result.current.data).toEqual([fresh]);

    await act(async () => {
      firstRequest.resolve([reservation(1)]);
      await firstRequest.promise;
    });
    expect(result.current.data).toEqual([fresh]);
    expect(result.current.loading).toBe(false);
  });
});

describe("useChargerSchedule", () => {
  test("requests the selected range and refetches on demand", async () => {
    const from = "2026-12-02T00:00:00";
    const to = "2026-12-03T00:00:00";
    const slot: ChargerScheduleSlot = { startTime: interval.from, endTime: interval.to, mine: false };
    mockGetSchedule.mockResolvedValue([slot]);
    const { result, rerender } = renderHook(
      ({ chargerId }) => useChargerSchedule(chargerId, from, to),
      { initialProps: { chargerId: 1 as number | null } }
    );

    await waitFor(() => expect(result.current).toMatchObject({
      data: [slot],
      loading: false,
      error: null,
    }));
    expect(mockGetSchedule).toHaveBeenNthCalledWith(
      1, 1, from, to, expect.any(AbortSignal)
    );

    act(() => result.current.refetch());
    await waitFor(() => expect(mockGetSchedule).toHaveBeenCalledTimes(2));
    expect(mockGetSchedule).toHaveBeenNthCalledWith(
      2, 1, from, to, expect.any(AbortSignal)
    );

    rerender({ chargerId: null });
    await waitFor(() => expect(result.current).toMatchObject({
      data: null,
      loading: false,
      error: null,
    }));
    expect(mockGetSchedule).toHaveBeenCalledTimes(2);
  });
});

describe("useReservationActions", () => {
  const request: CreateReservationRequest = {
    chargerId: 1,
    startTime: interval.from,
    durationHours: 2,
  };

  test("returns successful creates and cancels while updating loading state", async () => {
    const pending = deferred<Reservation>();
    const created = reservation(5);
    mockCreateReservation.mockReturnValueOnce(pending.promise);
    mockCancelReservation.mockResolvedValueOnce(undefined);
    const { result } = renderHook(() => useReservationActions());

    let createPromise!: Promise<Reservation>;
    act(() => {
      createPromise = result.current.createReservation(request);
    });
    expect(result.current.loading).toBe(true);
    await act(async () => {
      pending.resolve(created);
      await createPromise;
    });
    expect(result.current.loading).toBe(false);
    await act(async () => {
      await result.current.cancelReservation(5);
    });
    expect(mockCreateReservation).toHaveBeenCalledWith(request);
    expect(mockCancelReservation).toHaveBeenCalledWith(5);
    expect(result.current).toMatchObject({ loading: false, error: null });
  });

  test("reports create and cancel failures and rethrows each error", async () => {
    const createError = new ApiError(409, "RESERVATION_OVERLAP", "conflict");
    const cancelError = new ApiError(409, "RESERVATION_NOT_CANCELLABLE", "started");
    mockCreateReservation.mockRejectedValueOnce(createError);
    mockCancelReservation.mockRejectedValueOnce(cancelError);
    const { result } = renderHook(() => useReservationActions());

    await act(async () => {
      await expect(result.current.createReservation(request)).rejects.toBe(createError);
    });
    expect(result.current.error)
      .toBe("This time slot is already taken. The calendar has been refreshed; choose another time.");
    expect(result.current.loading).toBe(false);

    await act(async () => {
      await expect(result.current.cancelReservation(5)).rejects.toBe(cancelError);
    });
    expect(result.current.error)
      .toBe("A reservation that has already started cannot be cancelled.");
    expect(result.current.loading).toBe(false);
  });
});
