import { ErrorCode } from './errors';

export interface CreateResumeResponse {
  id: string;
}

/** Failure reasons a resume can be retried from, for both the server and the screen. */
export const RETRYABLE_FAILURE_REASONS: ErrorCode[] = [
  ErrorCode.SERVICE_UNAVAILABLE,
  ErrorCode.GITHUB_REPO_ANALYSIS_FAILED,
  ErrorCode.GITHUB_APP_SUSPENDED,
  ErrorCode.INTERNAL_ERROR,
];
