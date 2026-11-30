const BASE_URL = import.meta.env.VITE_ENERGY_ANALYSIS_API_BASE_URL;

export async function httpGet<T>(
  endpoint: string,
  params?: Record<string, string | number>,
  signal?: AbortSignal
): Promise<T> {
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

  const response = await fetch(url.toString());

  if (!response.ok) {
    throw new Error(`HTTP error ${response.status}`);
  }

  return response.json() as Promise<T>;
}
