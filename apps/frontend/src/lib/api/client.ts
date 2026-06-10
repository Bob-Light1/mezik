import type { ApiResponse } from '@mezik/types';
import { useAuthStore } from '@/lib/stores/auth.store';

/**
 * Typed error thrown for any non-2xx response. Carries the backend HTTP status
 * and message so React Query error boundaries and toasts can react precisely.
 */
export class ApiError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';

/** Options accepted by {@link apiFetch}, layered on top of the native fetch init. */
export interface ApiFetchOptions extends Omit<RequestInit, 'body'> {
  /** JSON-serialisable request body; serialised and content-typed automatically. */
  json?: unknown;
  /** Query-string parameters; `undefined` values are dropped. */
  query?: Record<string, string | number | boolean | undefined>;
  /** Skip the Authorization header even when a token is present. */
  anonymous?: boolean;
}

function buildUrl(path: string, query?: ApiFetchOptions['query']): string {
  const url = new URL(`${API_URL}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

/**
 * Exchanges the httpOnly refresh-token cookie for a fresh access token. Returns
 * the new token, or null when the session can no longer be renewed. A single
 * in-flight refresh is shared across concurrent 401s to avoid a thundering herd.
 */
let refreshInFlight: Promise<string | null> | null = null;

function refreshAccessToken(): Promise<string | null> {
  refreshInFlight ??= (async () => {
    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) return null;
      const body = (await response.json()) as ApiResponse<{ accessToken: string }>;
      useAuthStore.getState().setAccessToken(body.data.accessToken);
      return body.data.accessToken;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

/**
 * Single point of contact with the backend. Attaches the bearer token, unwraps
 * the {@link ApiResponse} envelope to return the inner payload, and transparently
 * refreshes the access token once on a 401 before replaying the request.
 *
 * @typeParam T - The shape of the unwrapped `data` payload.
 * @returns The `data` field of the backend response envelope, typed as `T`.
 * @throws {ApiError} When the response is not ok after the refresh attempt.
 */
export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
  const { json, query, anonymous, headers, ...rest } = options;

  const send = async (token: string | null): Promise<Response> => {
    return fetch(buildUrl(path, query), {
      ...rest,
      credentials: 'include',
      headers: {
        ...(json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token && !anonymous ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...(json !== undefined ? { body: JSON.stringify(json) } : {}),
    });
  };

  let response = await send(useAuthStore.getState().accessToken);

  if (response.status === 401 && !anonymous) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await send(refreshed);
    } else {
      useAuthStore.getState().logout();
    }
  }

  if (!response.ok) {
    const message = await extractErrorMessage(response);
    throw new ApiError(response.status, message);
  }

  // 204 No Content carries no envelope.
  if (response.status === 204) return undefined as T;

  const body = (await response.json()) as ApiResponse<T>;
  return body.data;
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { message?: string | string[] };
    if (Array.isArray(body.message)) return body.message.join(', ');
    return body.message ?? response.statusText;
  } catch {
    return response.statusText;
  }
}
