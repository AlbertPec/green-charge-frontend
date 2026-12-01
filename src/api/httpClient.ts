import { ApiError, toApiError } from "./apiError";
import { API_BASE_URL } from "./apiConfig";
import { t } from "@/i18n";

export const API_RESPONSE_TIMEOUT_MS = 3 * 60 * 1000;

async function request(
  endpoint: string,
  init?: RequestInit,
  params?: Record<string, string | number>
): Promise<Response> {
  if (!API_BASE_URL) {
    throw new ApiError(500, "API_BASE_URL_MISSING", t("errors.API_BASE_URL_MISSING"));
  }

  const url = new URL(API_BASE_URL + endpoint);

  if (params) {
    Object.entries(params).forEach(([key, value]) =>
      url.searchParams.append(key, String(value))
    );
  }

  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      reject(new DOMException("API response timed out", "TimeoutError"));
    }, API_RESPONSE_TIMEOUT_MS);
  });

  try {
    const response = await Promise.race([fetch(url.toString(), init), timeout]);

    if (!response.ok) {
      throw await toApiError(response);
    }

    return response;
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

export async function httpGet<T>(
  endpoint: string,
  params?: Record<string, string | number>,
  signal?: AbortSignal,
  headers?: Record<string, string>
): Promise<T> {
  const response = await request(endpoint, { signal, headers }, params);
  return response.json() as Promise<T>;
}

export async function httpPost<T>(
  endpoint: string,
  body: unknown,
  headers?: Record<string, string>,
  signal?: AbortSignal
): Promise<T> {
  const response = await request(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal,
  });
  return response.json() as Promise<T>;
}

export async function httpDelete(
  endpoint: string,
  headers?: Record<string, string>,
  signal?: AbortSignal
): Promise<void> {
  await request(endpoint, { method: "DELETE", headers, signal });
}
