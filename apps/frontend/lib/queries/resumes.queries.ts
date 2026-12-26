import {
  mutationOptions,
  queryOptions,
  skipToken,
} from '@tanstack/react-query';

import { retryResume } from '@/lib/actions/resumes.actions';
import { apiGet } from '@/lib/api/browser';
import { unwrap } from '@/lib/api/result';
import type {
  GetResumeOutput,
  ListResumesOutput,
  ResumeProgress,
} from '@/lib/types/resumes';

const GENERATING_REFETCH_MS = 10_000;

export const resumeQueries = {
  all: () => ['resumes'] as const,
  list: () =>
    queryOptions({
      queryKey: [...resumeQueries.all(), 'list'],
      queryFn: ({ signal }) =>
        unwrap(apiGet<ListResumesOutput>('/api/resumes', { signal })),
      // Short, because generation changes a resume's status without a mutation.
      // Not 0, which would refetch right after the server's copy arrives.
      staleTime: 10_000,
    }),
  detail: (id: string) =>
    queryOptions({
      queryKey: [...resumeQueries.all(), id],
      queryFn: ({ signal }) =>
        unwrap(
          apiGet<GetResumeOutput>(`/api/resumes/${encodeURIComponent(id)}`, {
            signal,
          }),
        ),
      // Once generated, only our own mutations change it, and they invalidate it.
      staleTime: 5 * 60_000,
      // The stream can miss the end of generation, so check for it here too.
      refetchInterval: ({ state }) =>
        state.data?.status === 'GENERATING' ? GENERATING_REFETCH_MS : false,
    }),
  /** Never fetches: `useResumeStream` writes each `GENERATING` message into it. */
  progress: (id: string) =>
    queryOptions<ResumeProgress>({
      queryKey: [...resumeQueries.all(), 'progress', id],
      queryFn: skipToken,
    }),
};

export const resumeMutations = {
  retry: (id: string) =>
    mutationOptions({
      mutationKey: [...resumeQueries.all(), 'retry', id],
      mutationFn: () => unwrap(retryResume(id)),
      // The failed run's last message would show the wrong stage in the new run.
      onMutate: (_variables, { client }) => {
        client.removeQueries({ queryKey: resumeQueries.progress(id).queryKey });
      },
      meta: {
        invalidates: [
          resumeQueries.detail(id).queryKey,
          resumeQueries.list().queryKey,
        ],
      },
    }),
};
