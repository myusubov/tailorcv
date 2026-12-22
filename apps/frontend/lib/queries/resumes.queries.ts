import { queryOptions, skipToken } from '@tanstack/react-query';

import type { ResumeProgress } from '@/lib/types/resumes';

export const resumeQueries = {
  all: () => ['resumes'] as const,
  /** Never fetches: `useResumeStream` writes each stream message into it. */
  progress: (id: string) =>
    queryOptions<ResumeProgress>({
      queryKey: [...resumeQueries.all(), 'progress', id],
      queryFn: skipToken,
    }),
};
