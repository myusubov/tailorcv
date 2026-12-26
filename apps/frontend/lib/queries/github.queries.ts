import { mutationOptions, queryOptions } from '@tanstack/react-query';

import {
  analyzeGithubRepos,
  initiateGithubAuth,
} from '@/lib/actions/github.actions';
import { apiGet } from '@/lib/api/browser';
import { unwrap } from '@/lib/api/result';
import type {
  AnalyzeGithubReposInput,
  GetGithubConnectionOutput,
  GetGithubReposOutput,
} from '@/lib/types/github';

export const githubQueries = {
  all: () => ['github'] as const,
  connection: () =>
    queryOptions({
      queryKey: [...githubQueries.all(), 'connection'],
      queryFn: ({ signal }) =>
        unwrap(
          apiGet<GetGithubConnectionOutput>('/api/github/connection', {
            signal,
          }),
        ),
      // Connecting leaves the app and reloads it, which clears this cache.
      staleTime: 5 * 60_000,
    }),
  repos: () =>
    queryOptions({
      queryKey: [...githubQueries.all(), 'repos'],
      queryFn: ({ signal }) =>
        unwrap(apiGet<GetGithubReposOutput>('/api/github/repos', { signal })),
      // Users push code and share repositories on GitHub, outside this app.
      staleTime: 60_000,
    }),
};

export const githubMutations = {
  connect: () =>
    mutationOptions({
      mutationKey: [...githubQueries.all(), 'connect'],
      mutationFn: () => unwrap(initiateGithubAuth()),
    }),
  analyze: () =>
    mutationOptions({
      mutationKey: [...githubQueries.all(), 'analyze'],
      mutationFn: (input: AnalyzeGithubReposInput) =>
        unwrap(analyzeGithubRepos(input)),
      meta: { errorToast: false },
    }),
};
