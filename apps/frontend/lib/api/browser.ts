import { ErrorCode } from 'shared';

import type { ApiResult } from '@/lib/api/result';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isApiResult(value: unknown): value is ApiResult<unknown> {
  if (!isRecord(value)) return false;
  if (typeof value.ok !== 'boolean') return false;
  if (typeof value.status !== 'number') return false;

  if (value.ok) return 'data' in value;

  return (
    isRecord(value.error) &&
    typeof value.error.message === 'string' &&
    typeof value.error.code === 'string'
  );
}

/**
 * Reads one of this app's own `/api` routes from the browser.
 * Rejects when the request itself fails, so call it through `unwrap`.
 */
export async function apiGet<T>(
  path: string,
  { signal }: { signal?: AbortSignal } = {},
): Promise<ApiResult<T>> {
  const response = await fetch(path, {
    cache: 'no-store',
    headers: { Accept: 'application/json' },
    signal,
  });

  const body: unknown = await response.json().catch(() => null);
  if (!isApiResult(body)) {
    return {
      ok: false,
      status: response.ok ? 502 : response.status,
      error: {
        message: 'Invalid response from server',
        code: ErrorCode.INVALID_RESPONSE,
      },
    };
  }
  return body as ApiResult<T>;
}
