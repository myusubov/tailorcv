import { ErrorCode, type ApiResponse } from 'shared';

export type ApiOk<T> = {
  ok: true;
  status: number;
  data: T;
  meta?: ApiResponse<T>['meta'];
};

export type ApiErr = {
  ok: false;
  status: number;
  error: { message: string; code: ErrorCode; details?: unknown };
  meta?: ApiResponse['meta'];
};

export type ApiResult<T> = ApiOk<T> | ApiErr;

/** The one error type that queries and mutations fail with. */
export class ApiRequestError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  readonly details?: unknown;

  constructor({
    status,
    error,
    cause,
  }: Pick<ApiErr, 'status' | 'error'> & { cause?: unknown }) {
    super(error.message, { cause });
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = error.code;
    this.details = error.details;
  }
}

/**
 * Returns the data of an `ApiResult`, or throws its error as `ApiRequestError`.
 * A call that rejects never got an answer, so it is thrown as `NETWORK_ERROR`
 * with status 0.
 */
export async function unwrap<T>(pending: Promise<ApiResult<T>>): Promise<T> {
  let result: ApiResult<T>;
  try {
    result = await pending;
  } catch (cause) {
    throw new ApiRequestError({
      status: 0,
      error: { message: 'Network error', code: ErrorCode.NETWORK_ERROR },
      cause,
    });
  }

  if (!result.ok) throw new ApiRequestError(result);
  return result.data;
}
