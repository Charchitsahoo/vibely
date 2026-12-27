interface ApiResponse<T> {
  status: 'ok' | 'error';
  message?: string;
  errors?: Record<string, string>;
  data?: T;
}

/** A request that failed, with a message that can be shown to people. */
export class ApiError extends Error {
  /** HTTP status, or 0 when the API could not be reached. */
  readonly status: number;
  /** Messages for individual fields, keyed by field name. */
  readonly fields: Record<string, string>;

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fields = fields;
  }
}

/** Long enough for a slow phone connection, but not forever. */
const TIMEOUT_MS = 25_000;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}

/** Turns anything that went wrong into an error with a message for people. */
export function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError(0, 'Something went wrong. Try again.');
}

export async function callApi<T = undefined>(
  path: string,
  { method = 'GET', body, signal }: RequestOptions = {},
): Promise<T> {
  const timeout = AbortSignal.timeout(TIMEOUT_MS);
  let response: Response;
  let result: ApiResponse<T>;
  try {
    response = await fetch(`/api${path}`, {
      method,
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      ...(body !== undefined && {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    });
    result = (await response.json()) as ApiResponse<T>;
  } catch (error) {
    if (signal?.aborted) throw error;
    if (timeout.aborted) throw new ApiError(0, 'This is taking too long. Please try again.');
    throw new ApiError(0, "Vibely can't be reached. Check your connection and try again.");
  }

  if (!response.ok) {
    throw new ApiError(response.status, result.message ?? 'Something went wrong', result.errors);
  }
  return result.data as T;
}
