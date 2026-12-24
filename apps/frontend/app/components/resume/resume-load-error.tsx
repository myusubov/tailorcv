'use client';

import { useRouter } from 'next/navigation';

import { ErrorState } from '@/app/components/ui/error-state';
import type { ApiErr } from '@/lib/api/result';

/** Shows a full-page error for a resume that did not load. Retrying runs the server page again. */
export function ResumeLoadError({ error }: { error: ApiErr['error'] }) {
  const router = useRouter();

  return (
    <ErrorState
      title="We couldn’t load your resume"
      error={error}
      onRetry={() => router.refresh()}
    />
  );
}
