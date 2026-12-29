import { toast } from '@heroui/react';
import {
  mutationOptions,
  queryOptions,
  skipToken,
} from '@tanstack/react-query';

import {
  deleteResume,
  duplicateResume,
  retryResume,
  updateResume,
} from '@/lib/actions/resumes.actions';
import { apiGet } from '@/lib/api/browser';
import { unwrap } from '@/lib/api/result';
import type {
  DuplicateResumeInput,
  GetResumeOutput,
  ListResumesOutput,
  ResumeProgress,
  UpdateResumeInput,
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
  rename: () =>
    mutationOptions({
      mutationKey: [...resumeQueries.all(), 'rename'],
      mutationFn: (input: UpdateResumeInput) => unwrap(updateResume(input)),
      onMutate: async ({ id, ...body }, { client }) => {
        const detailKey = resumeQueries.detail(id).queryKey;
        const listKey = resumeQueries.list().queryKey;
        // A fetch still in flight would overwrite the new name with the old one.
        await client.cancelQueries({ queryKey: detailKey });
        await client.cancelQueries({ queryKey: listKey });

        const previousResume = client.getQueryData(detailKey);
        const previousResumes = client.getQueryData(listKey);
        // A stand-in until the refetch brings the server's time.
        const changes = { ...body, updatedAt: new Date().toISOString() };

        client.setQueryData(
          detailKey,
          (resume) => resume && { ...resume, ...changes },
        );
        client.setQueryData(listKey, (resumes) =>
          resumes?.map((resume) =>
            resume.id === id ? { ...resume, ...changes } : resume,
          ),
        );

        return { previousResume, previousResumes };
      },
      onError: (_error, { id }, onMutateResult, { client }) => {
        client.setQueryData(
          resumeQueries.detail(id).queryKey,
          onMutateResult?.previousResume,
        );
        client.setQueryData(
          resumeQueries.list().queryKey,
          onMutateResult?.previousResumes,
        );
      },
      meta: { invalidates: [resumeQueries.all()] },
    }),
  delete: () =>
    mutationOptions({
      mutationKey: [...resumeQueries.all(), 'delete'],
      mutationFn: (id: string) => unwrap(deleteResume(id)),
      onMutate: async (id, { client }) => {
        const listKey = resumeQueries.list().queryKey;
        // A fetch still in flight would bring the deleted resume back.
        await client.cancelQueries({ queryKey: listKey });

        const previousResumes = client.getQueryData(listKey);

        client.setQueryData(listKey, (resumes) =>
          resumes?.filter((resume) => resume.id !== id),
        );

        return { previousResumes };
      },
      onError: (_error, _id, onMutateResult, { client }) => {
        client.setQueryData(
          resumeQueries.list().queryKey,
          onMutateResult?.previousResumes,
        );
      },
      // Removed only once the server confirms, so a failure loses nothing.
      onSuccess: (_data, id, _onMutateResult, { client }) => {
        client.removeQueries({ queryKey: resumeQueries.detail(id).queryKey });
      },
      // Not `all()`, which would refetch the deleted resume if it were open.
      meta: { invalidates: [resumeQueries.list().queryKey] },
    }),
  retry: (id: string) =>
    mutationOptions({
      mutationKey: [...resumeQueries.all(), 'retry'],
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
  duplicate: () =>
    mutationOptions({
      mutationKey: [...resumeQueries.all(), 'duplicate'],
      mutationFn: (input: DuplicateResumeInput) =>
        unwrap(duplicateResume(input)),
      onMutate: ({ id }, { client }) => {
        const source = client
          .getQueryData(resumeQueries.list().queryKey)
          ?.find((resume) => resume.id === id);
        const toastKey = toast('Duplicating resume', {
          description: source?.name,
          isLoading: true,
          timeout: 0,
        });

        return { toastKey };
      },
      // Not `onSuccess`: this waits for the list refetch, so the copy is on screen.
      // While another list change runs, that refetch is skipped and this is early.
      onSettled: (copy, _error, _input, onMutateResult) => {
        if (onMutateResult) toast.close(onMutateResult.toastKey);
        if (copy) {
          toast.success('Resume duplicated', { description: copy.name });
        }
      },
      // Not optimistic: only the server can make the copy and its id.
      meta: { invalidates: [resumeQueries.list().queryKey] },
    }),
};
