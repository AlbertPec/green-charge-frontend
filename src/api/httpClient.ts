import { toApiError } from "./apiError";

const BASE_URL = import.meta.env.VITE_ENERGY_ANALYSIS_API_BASE_URL;

async function request(
  endpoint: string,
  init?: RequestInit,
  params?: Record<string, string | number>
): Promise<Response> {
  if (!BASE_URL) {
    throw new Error(
      "VITE_ENERGY_ANALYSIS_API_BASE_URL is not configured."
    );
  }

  const url = new URL(BASE_URL + endpoint);

  if (params) {
    Object.entries(params).forEach(([key, value]) =>
      url.searchParams.append(key, String(value))
    );
  }

  const response = await fetch(url.toString(), init);

  if (!response.ok) {
    throw await toApiError(response);
  }

  return response;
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
