'use client';

import type { ReactNode } from 'react';
import { Button, Spinner } from '@heroui/react';
import Image from 'next/image';

import { BrandLockup } from '@/app/components/ui/brand-lockup';
import type { ApiRequestError } from '@/lib/api/result';
import { retrieveErrorMessage } from '@/lib/utils/error-toast';

interface ErrorStateProps {
  /** Path of a 376×220 picture made for this error. */
  image?: string;
  title?: string;
  description?: string;
  error?: { code: string; message: string } | ApiRequestError | null;
  onRetry?: () => void;
  isRetrying?: boolean;
  retryLabel?: string;
  /** Use `outline` when `action` is the better way forward. */
  retryVariant?: 'primary' | 'outline';
  /** Shown between the message and the buttons. */
  details?: ReactNode;
  /** An action that is not a click handler, such as a link. */
  action?: ReactNode;
  /** Use `page` on pages with navigation, which `window` would cover or sit under. */
  placement?: 'window' | 'page';
}

/**
 * Renders an error as a centered card, over the whole window by default.
 * `description` wins over the message derived from `error`.
 */
export function ErrorState({
  image,
  title = 'Something went wrong',
  description,
  error,
  onRetry,
  isRetrying = false,
  retryLabel = 'Try again',
  retryVariant = 'primary',
  details,
  action,
  placement = 'window',
}: ErrorStateProps) {
  const message = description ?? retrieveErrorMessage(error);
  const isWindow = placement === 'window';

  return (
    // Fixed, because a parent such as onboarding limits the width of its content.
    <div
      className={
        isWindow ? 'brand-backdrop fixed inset-0 overflow-y-auto' : undefined
      }
    >
      <div
        className={`flex items-center justify-center p-4 md:px-6 md:py-10 ${isWindow ? 'min-h-full' : 'min-h-[80svh]'}`}
      >
        <div
          className={`bg-surface flex w-full max-w-md flex-col gap-6 rounded-2xl p-5 sm:p-8 ${isWindow ? '' : 'border-border border'}`}
        >
          <BrandLockup />

          {image && (
            <Image
              src={image}
              alt=""
              width={376}
              height={220}
              unoptimized
              loading="eager"
              className="h-auto w-full rounded-xl"
            />
          )}

          <div className="flex flex-col gap-2 text-center">
            <h1 className="auth-display text-foreground text-3xl">{title}</h1>
            {message && (
              <p className="text-muted text-[0.9375rem] leading-relaxed">
                {message}
              </p>
            )}
          </div>

          {details}

          {(action || onRetry) && (
            // On phones every button takes the width of the longest one.
            <div className="flex flex-wrap justify-center gap-3 max-sm:grid max-sm:*:w-full">
              {action}
              {onRetry && (
                <Button
                  size="lg"
                  variant={retryVariant}
                  isPending={isRetrying}
                  onPress={onRetry}
                >
                  {({ isPending }) => (
                    <>
                      {isPending && <Spinner color="current" size="sm" />}
                      {retryLabel}
                    </>
                  )}
                </Button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
