'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { ErrorState } from './error-state';

interface PageLoadErrorProps {
  /** Path of a 376×220 picture made for this error. */
  image: string;
  title: string;
  description: string;
}

/** Shows an error in place of a page whose data did not load. Retrying runs the server page again. */
export function PageLoadError({
  image,
  title,
  description,
}: PageLoadErrorProps) {
  const router = useRouter();
  const [isRetrying, startRetry] = useTransition();

  return (
    <main>
      <ErrorState
        placement="page"
        image={image}
        title={title}
        description={description}
        onRetry={() => startRetry(() => router.refresh())}
        isRetrying={isRetrying}
      />
    </main>
  );
}
