export class ApiError extends Error {
  readonly status: number;
  readonly code: string | null;

  constructor(status: number, code: string | null, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export async function toApiError(response: Response): Promise<ApiError> {
  const fallback = `HTTP error ${response.status}`;
  try {
    const body = await response.json();
    const source = body?.error ?? body;
    const code = typeof source?.code === "string" ? source.code : null;
    const message =
      typeof source?.message === "string" ? source.message : fallback;
    return new ApiError(response.status, code, message);
  } catch {
    return new ApiError(response.status, null, fallback);
  }
}