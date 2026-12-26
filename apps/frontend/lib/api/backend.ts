import 'server-only';

import { auth } from '@clerk/nextjs/server';
import { ErrorCode, type ApiResponse } from 'shared';

import type { ApiResult } from '@/lib/api/result';
import { config } from '@/lib/config/env';

const API_PREFIX = '/api/v1';
const READ_TIMEOUT_MS = 10_000;
const WRITE_TIMEOUT_MS = 15_000;

/** Thrown by `backendFetch` when the user has no session. */
export class AuthRequiredError extends Error {
  constructor() {
    super('Authentication required');
    this.name = 'AuthRequiredError';
  }
}

type BackendFetchOptions = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
  redirect?: RequestRedirect;
};

function buildBackendUrl(path: string) {
  return new URL(`${API_PREFIX}/${path.replace(/^\/+/, '')}`, config.apiUrl);
}

/**
 * Sends a request to the backend as the signed-in user and returns the raw
 * response. Sets no time limit, so a stream can stay open.
 * @throws When the user has no session, or the backend cannot be reached.
 */
export async function backendFetch(
  path: string,
  { method = 'GET', body, signal, redirect }: BackendFetchOptions = {},
): Promise<Response> {
  const token = await (await auth()).getToken().catch(() => null);
  if (!token) throw new AuthRequiredError();

  const headers = new Headers({
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  });
  if (body !== undefined) headers.set('Content-Type', 'application/json');

  return fetch(buildBackendUrl(path), {
    method,
    headers,
    body: JSON.stringify(body),
    signal,
    redirect,
    cache: 'no-store',
  });
}

/**
 * Sends a JSON request to the backend as the signed-in user.
 * Never throws: an unreachable backend or a timeout resolves as a 502
 * `NETWORK_ERROR`, a missing session as a 401 `UNAUTHORIZED`. A write that timed
 * out may still finish on the backend.
 */
export async function backendRequest<T>(
  path: string,
  options: Omit<BackendFetchOptions, 'signal'> = {},
): Promise<ApiResult<T>> {
  const isRead = (options.method ?? 'GET') === 'GET';

  try {
    const response = await backendFetch(path, {
      ...options,
      signal: AbortSignal.timeout(isRead ? READ_TIMEOUT_MS : WRITE_TIMEOUT_MS),
    });

    if (response.status === 204) {
      return { ok: true, status: 204, data: null as T };
    }

    const payload = (await response
      .json()
      .catch(() => null)) as ApiResponse<T> | null;

    if (!payload) {
      return {
        ok: false,
        // A 2xx without a readable body is still a failure for the caller.
        status: response.ok ? 502 : response.status,
        error: {
          message: 'Invalid response from server',
          code: ErrorCode.INVALID_RESPONSE,
        },
      };
    }

    if (!response.ok || payload.success === false) {
      return {
        ok: false,
        status: response.status,
        error: {
          message:
            payload.error?.message ?? response.statusText ?? 'Request failed',
          code: (payload.error?.code as ErrorCode) ?? ErrorCode.INTERNAL_ERROR,
          details: payload.error?.details,
        },
        meta: payload.meta,
      };
    }

    return {
      ok: true,
      status: response.status,
      data: payload.data as T,
      meta: payload.meta,
    };
  } catch (error) {
    if (error instanceof AuthRequiredError) {
      return {
        ok: false,
        status: 401,
        error: { message: error.message, code: ErrorCode.UNAUTHORIZED },
      };
    }
    return {
      ok: false,
      status: 502,
      error: { message: 'Network error', code: ErrorCode.NETWORK_ERROR },
    };
  }
}
