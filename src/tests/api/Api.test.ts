jest.mock("@/api/apiConfig", () => ({
  API_BASE_URL: "https://energy.example/api",
}));

import { ApiError, toApiError } from "@/api/apiError";
import { cancelReservation, createReservation, getChargerSchedule, getChargers, getReservations } from "@/api/chargerApi";
import { getAverageEnergySources, getChargingRecommendation, getForecast } from "@/api/energyAnalysisApi";
import { API_RESPONSE_TIMEOUT_MS, httpDelete, httpGet, httpPost } from "@/api/httpClient";

const fetchMock = jest.fn();
const originalFetch = global.fetch;

function response(body: unknown, status = 200, ok = true): Response {
  return {
    ok,
    status,
    json: jest.fn().mockResolvedValue(body),
  } as unknown as Response;
}

beforeEach(() => {
  fetchMock.mockReset();
  global.fetch = fetchMock;
  localStorage.clear();
});

afterAll(() => {
  global.fetch = originalFetch;
});

describe("httpClient", () => {
  test("allows API responses up to three minutes", async () => {
    jest.useFakeTimers();
    fetchMock.mockReturnValueOnce(new Promise<Response>(() => undefined));

    const request = httpGet("/chargers");
    jest.advanceTimersByTime(API_RESPONSE_TIMEOUT_MS);

    await expect(request).rejects.toMatchObject({
      name: "TimeoutError",
      message: "API response timed out",
    });
    jest.useRealTimers();
  });

  test("adds the configured base URL, query parameters, headers, and abort signal", async () => {
    const data = [{ id: 1 }];
    const signal = new AbortController().signal;
    fetchMock.mockResolvedValueOnce(response(data));

    await expect(
      httpGet("/chargers", { query: "A&B", limit: 3 }, signal, { "X-Test": "yes" })
    ).resolves.toEqual(data);

    expect(fetchMock).toHaveBeenCalledWith(
      "https://energy.example/api/chargers?query=A%26B&limit=3",
      { signal, headers: { "X-Test": "yes" } }
    );
  });

  test("sends JSON for POST and supports DELETE without parsing a response body", async () => {
    const postBody = { chargerId: 7, durationHours: 2 };
    const signal = new AbortController().signal;
    fetchMock
      .mockResolvedValueOnce(response({ saved: true }))
      .mockResolvedValueOnce(response(undefined, 204));

    await expect(httpPost("/reservations", postBody, { "X-User-Id": "user-1" }, signal))
      .resolves.toEqual({ saved: true });
    await expect(httpDelete("/reservations/5", { "X-User-Id": "user-1" }, signal))
      .resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenNthCalledWith(1, "https://energy.example/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-User-Id": "user-1" },
      body: JSON.stringify(postBody),
      signal,
    });
    expect(fetchMock).toHaveBeenNthCalledWith(2, "https://energy.example/api/reservations/5", {
      method: "DELETE",
      headers: { "X-User-Id": "user-1" },
      signal,
    });
  });

  test("converts unsuccessful HTTP responses to ApiError", async () => {
    fetchMock.mockResolvedValueOnce(
      response({ error: { code: "RESERVATION_OVERLAP", message: "Already reserved" } }, 409, false)
    );

    await expect(httpGet("/reservations")).rejects.toMatchObject({
      name: "ApiError",
      status: 409,
      code: "RESERVATION_OVERLAP",
      message: "Already reserved",
    });
  });
});

describe("chargerApi", () => {
  test("builds charger, schedule, reservation, create, and cancel requests", async () => {
    const userId = "test-user";
    localStorage.setItem("green-charge-user-id", userId);
    const signal = new AbortController().signal;
    const startTime = "2026-12-02T10:00:00";
    const endTime = "2026-12-02T12:00:00";

    fetchMock
      .mockResolvedValueOnce(response([{ id: 7, name: "Charger 7" }]))
      .mockResolvedValueOnce(response([{ startTime, endTime, mine: true }]))
      .mockResolvedValueOnce(response([{ id: 11, chargerId: 7 }]))
      .mockResolvedValueOnce(response({ id: 12, chargerId: 7 }))
      .mockResolvedValueOnce(response(undefined, 204));

    await expect(getChargers(signal)).resolves.toEqual([{ id: 7, name: "Charger 7" }]);
    await expect(getChargerSchedule(7, startTime, endTime, signal)).resolves.toEqual([
      { startTime, endTime, mine: true },
    ]);
    await expect(getReservations(signal)).resolves.toEqual([{ id: 11, chargerId: 7 }]);
    await expect(createReservation({ chargerId: 7, startTime, durationHours: 2 }))
      .resolves.toEqual({ id: 12, chargerId: 7 });
    await expect(cancelReservation(12)).resolves.toBeUndefined();

    expect(fetchMock).toHaveBeenNthCalledWith(1, "https://energy.example/api/chargers", {
      signal,
      headers: undefined,
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `https://energy.example/api/chargers/7/schedule?from=${encodeURIComponent(startTime)}&to=${encodeURIComponent(endTime)}`,
      { signal, headers: { "X-User-Id": userId } }
    );
    expect(fetchMock).toHaveBeenNthCalledWith(3, "https://energy.example/api/reservations", {
      signal,
      headers: { "X-User-Id": userId },
    });
    expect(fetchMock).toHaveBeenNthCalledWith(4, "https://energy.example/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-User-Id": userId },
      body: JSON.stringify({ chargerId: 7, startTime, durationHours: 2 }),
      signal: undefined,
    });
    expect(fetchMock).toHaveBeenNthCalledWith(5, "https://energy.example/api/reservations/12", {
      method: "DELETE",
      headers: { "X-User-Id": userId },
      signal: undefined,
    });
  });
});

describe("energyAnalysisApi", () => {
  test("requests energy mix, recommendations, and forecasts with the expected parameters", async () => {
    const signal = new AbortController().signal;
    const mix = { today: {}, tomorrow: {}, afterTomorrow: {} };
    const recommendation = { windowDateTimeStart: "2026-12-02T10:00:00" };
    const forecast = { forecast: [] };
    fetchMock
      .mockResolvedValueOnce(response(mix))
      .mockResolvedValueOnce(response(recommendation))
      .mockResolvedValueOnce(response(forecast));

    await expect(getAverageEnergySources(signal)).resolves.toEqual(mix);
    await expect(getChargingRecommendation(4)).resolves.toEqual(recommendation);
    await expect(getForecast(signal)).resolves.toEqual(forecast);

    expect(fetchMock).toHaveBeenNthCalledWith(1, "https://energy.example/api/energy/mix", {
      signal,
      headers: undefined,
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      "https://energy.example/api/energy/optimal-charging-window?windowHours=4",
      { signal: undefined, headers: undefined }
    );
    expect(fetchMock).toHaveBeenNthCalledWith(3, "https://energy.example/api/energy/forecast", {
      signal,
      headers: undefined,
    });
  });
});

describe("ApiError and toApiError", () => {
  test("preserves status, code, message, and Error identity", async () => {
    const apiError = new ApiError(422, "INVALID_DURATION", "Choose a valid duration");
    expect(apiError).toBeInstanceOf(Error);
    expect(apiError.name).toBe("ApiError");
    expect(apiError.status).toBe(422);
    expect(apiError.code).toBe("INVALID_DURATION");
    expect(apiError.message).toBe("Choose a valid duration");

    await expect(
      toApiError(response({ error: { code: "START_IN_PAST", message: "Too late" } }, 400, false))
    ).resolves.toMatchObject({
      name: "ApiError",
      status: 400,
      code: "START_IN_PAST",
      message: "Too late",
    });
  });

  test("accepts flat API errors and falls back for missing or unreadable error details", async () => {
    await expect(toApiError(response({ code: "NO_SLOT", message: "Unavailable" }, 409, false)))
      .resolves.toMatchObject({ status: 409, code: "NO_SLOT", message: "Unavailable" });
    await expect(toApiError(response({ message: 42 }, 502, false)))
      .resolves.toMatchObject({ status: 502, code: null, message: "HTTP error 502" });

    const unreadable = {
      status: 503,
      json: jest.fn().mockRejectedValue(new SyntaxError("invalid JSON")),
    } as unknown as Response;
    await expect(toApiError(unreadable))
      .resolves.toMatchObject({ status: 503, code: null, message: "HTTP error 503" });
  });
});
