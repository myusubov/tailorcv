import { toast } from '@heroui/react';
import {
  MutationCache,
  partialMatchKey,
  QueryCache,
  QueryClient,
  type Mutation,
  type QueryKey,
} from '@tanstack/react-query';
import { ErrorCode } from 'shared';

import type { ApiRequestError } from '@/lib/api/result';
import { buildLoginUrl } from '@/lib/auth/login-auth-reason';
import { showErrorToast } from '@/lib/utils/error-toast';

type AppMutationMeta = {
  /** Queries this mutation makes out of date. */
  invalidates?: QueryKey[];
  /** Set to `false` when the caller shows the error itself. */
  errorToast?: boolean;
  successMessage?: string;
};

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiRequestError;
    mutationMeta: AppMutationMeta;
  }
}

type RunningMutations = Set<Pick<Mutation, 'meta'>>;

const STALE_TIME_MS = 60_000;

// Only the full page load from the redirect below resets this; a soft
// navigation would leave it set and block later redirects.
let hasRedirectedToLogin = false;

function redirectToLogin() {
  if (hasRedirectedToLogin) return;

  hasRedirectedToLogin = true;
  window.location.href = buildLoginUrl({ reason: 'session_expired' });
}

/**
 * Refetching while another change to the same data runs would undo it on screen.
 * Keys are matched in both directions, since a shorter key covers longer ones.
 */
function isStillChanging({
  queryKey,
  running,
}: {
  queryKey: QueryKey;
  running: RunningMutations;
}) {
  return [...running].some((mutation) =>
    mutation.meta?.invalidates?.some(
      (key) => partialMatchKey(key, queryKey) || partialMatchKey(queryKey, key),
    ),
  );
}

function makeMutationCache() {
  // Not `isMutating()`: a mutation still counts there while it waits for its own
  // refetch, so two that finish together would each skip refetching.
  const running: RunningMutations = new Set();

  return new MutationCache({
    onMutate: (_variables, mutation) => {
      running.add(mutation);
    },
    onSuccess: (_data, _variables, _onMutateResult, mutation) => {
      if (mutation.meta?.successMessage) {
        toast.success(mutation.meta.successMessage);
      }
    },
    onError: (error, variables, _onMutateResult, mutation) => {
      if (error.code === ErrorCode.UNAUTHORIZED) {
        redirectToLogin();
        return;
      }
      if (mutation.meta?.errorToast === false) return;

      showErrorToast(error, {
        onRetry: () => {
          // A failed retry comes back through onError, so there is nothing to catch.
          mutation.execute(variables).catch(() => {});
        },
      });
    },
    // On errors too: a rolled-back optimistic value can be older than the server's.
    onSettled: (
      _data,
      _error,
      _variables,
      _onMutateResult,
      mutation,
      context,
    ) => {
      running.delete(mutation);

      const outdated = (mutation.meta?.invalidates ?? []).filter(
        (queryKey) => !isStillChanging({ queryKey, running }),
      );
      return Promise.all(
        outdated.map((queryKey) =>
          context.client.invalidateQueries({ queryKey }),
        ),
      );
    },
  });
}

/**
 * Creates the query client with the rules every query and mutation follows:
 * how long data is fresh, when to retry, how errors are shown and what a mutation
 * refetches. A mutation stays pending until the queries it invalidates are refetched.
 */
export function makeQueryClient() {
  return new QueryClient({
    queryCache: new QueryCache({
      onError: (error) => {
        if (error.code === ErrorCode.UNAUTHORIZED) redirectToLogin();
      },
    }),
    mutationCache: makeMutationCache(),
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        refetchOnWindowFocus: false,
        // Status 0 means no answer arrived. A 4xx would only fail again.
        retry: (failureCount, error) =>
          failureCount < 1 && (error.status === 0 || error.status >= 500),
      },
    },
  });
}
