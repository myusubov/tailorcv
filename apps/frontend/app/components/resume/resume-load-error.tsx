'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ErrorState } from '@/app/components/ui/error-state';

/** Shows a full-page error for a resume that did not load. Retrying runs the server page again. */
export function ResumeLoadError() {
  const router = useRouter();
  const [isRetrying, startRetry] = useTransition();

  return (
    <main>
      <ErrorState
        image="/images/errors/cat-on-resume.svg"
        title="We couldn’t load your resume"
        description="Something went wrong on our side. Your resume is safe. Wait a moment, then try again."
        onRetry={() => startRetry(() => router.refresh())}
        isRetrying={isRetrying}
      />
    </main>
  );
}
