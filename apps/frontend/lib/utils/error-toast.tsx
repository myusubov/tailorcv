'use client';

import { toast } from '@heroui/react';
import { ErrorCode } from 'shared';
import type { ApiRequestError } from '@/lib/api/result';

export const FRIENDLY_ERROR_MESSAGES: Partial<Record<ErrorCode, string>> = {
  [ErrorCode.AI_GENERATION_ERROR]:
    'Our AI is currently unavailable. Please try again shortly.',
  [ErrorCode.AI_PARSE_ERROR]:
    'AI generated an invalid response. Usually, retrying fixes this!',
  [ErrorCode.AI_TIMEOUT_ERROR]:
    'The AI took too long to respond. It might be busy.',
  [ErrorCode.NETWORK_ERROR]:
    "We couldn't reach our servers. Please try again in a moment.",
  [ErrorCode.INVALID_RESPONSE]:
    'We got an unexpected response from our servers. Please try again.',
  [ErrorCode.VALIDATION_ERROR]: 'Please fix any errors in the form.',
  [ErrorCode.INTERNAL_ERROR]: 'Something went wrong. Please try again.',
  [ErrorCode.USER_NOT_FOUND]:
    "We couldn't find your account. Try signing out and back in.",
  [ErrorCode.GITHUB_REPOS_FETCH_FAILED]:
    'Failed to fetch repositories. Please try again.',
  [ErrorCode.GITHUB_CONNECTION_REQUIRED]:
    'Your GitHub connection needs to be renewed. Please reconnect GitHub.',
  [ErrorCode.GITHUB_API_ERROR]:
    'GitHub is having problems right now. Please try again shortly.',
  [ErrorCode.GITHUB_APP_SUSPENDED]:
    'The TailorCV GitHub app is suspended on your account. Ask the account owner to unsuspend it in their GitHub settings.',
};

export const retrieveErrorMessage = (
  error: { code: string; message: string } | ApiRequestError | null | undefined,
) => {
  if (!error) return;
  const code = error.code as ErrorCode;
  return FRIENDLY_ERROR_MESSAGES[code] || error.message;
};

interface ShowErrorToastOptions {
  onRetry?: (data: any) => void;
  data?: any;
  duration?: number;
}

/**
 * A centralized utility to show standardized error toasts with user-friendly messages
 * and automatic 'Retry' actions for specific error codes.
 */
export function showErrorToast(
  error: { code: string; message: string } | ApiRequestError | null | undefined,
  options?: ShowErrorToastOptions,
) {
  if (!error) return;

  const code = error.code as ErrorCode;
  const friendlyMessage = FRIENDLY_ERROR_MESSAGES[code] || error.message;

  // Automatically add "Retry" button for specific errors if onRetry is provided
  const needsRetryAction =
    [
      ErrorCode.AI_TIMEOUT_ERROR,
      ErrorCode.AI_PARSE_ERROR,
      ErrorCode.AI_GENERATION_ERROR,
      ErrorCode.NETWORK_ERROR,
      ErrorCode.INTERNAL_ERROR,
      ErrorCode.INVALID_RESPONSE,
    ].includes(code) && !!options?.onRetry;

  toast.danger(friendlyMessage, {
    actionProps: needsRetryAction
      ? {
          children: 'Retry',
          onPress: () => options.onRetry?.(options.data),
        }
      : undefined,
    // Longer with Retry, to give time to reach the button.
    timeout: options?.duration ?? (needsRetryAction ? 10_000 : undefined),
  });
}
