'use client';

import { useEffect, useRef } from 'react';
import { buttonVariants, toast } from '@heroui/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import type { ApiRequestError } from '@/lib/api/result';
import { githubMutations, githubQueries } from '@/lib/queries/github.queries';
import { showErrorToast } from '@/lib/utils/error-toast';
import { GlobalLoading } from '@/app/components/ui/global-loading';
import { GitHubConnectView } from './github-connect-view';
import { GitHubRepoSelectionView } from './github-repo-selection-view';
import { useQueryStates, parseAsString } from 'nuqs';
import { ErrorState } from '@/app/components/ui/error-state';
import { ErrorCode, type GitHubRepo } from 'shared';
import { useRouter } from 'next/navigation';
import { ROUTES } from '@/lib/config';
import { GITHUB_APP_SETTINGS_URL } from '@/lib/constants/github';

/**
 * Coordinates GitHub connection, repository loading, and resume creation for onboarding.
 * Only the initial connection check blocks the viewport; a created resume navigates to
 * its page. A suspended app, loading errors and a required reconnect show an error page;
 * other creation errors show a toast, except an expired session, which redirects.
 */
export function GitHubStep() {
  const router = useRouter();

  // A retry of the same selection must reuse the key so the backend can
  // recognise it; a different selection is a new attempt with a new key.
  const lastAttemptRef = useRef<{ key: string; repoIds: number[] }>({
    key: crypto.randomUUID(),
    repoIds: [],
  });

  const connectMutation = useMutation(githubMutations.connect());

  // Handle OAuth search params using nuqs
  const [oauthParams, setOauthParams] = useQueryStates(
    {
      status: parseAsString,
    },
    {
      history: 'replace',
      shallow: true,
    },
  );

  const {
    data: githubConnection,
    isLoading: isLoadingConnection,
    error: connectionError,
  } = useQuery(githubQueries.connection());

  const {
    data: githubRepos,
    isLoading: isLoadingRepos,
    isFetching: isFetchingRepos,
    error: reposError,
    refetch: refetchRepos,
  } = useQuery({
    ...githubQueries.repos(),
    enabled: !!githubConnection && !connectionError,
  });

  const analyzeMutation = useMutation(githubMutations.analyze());

  const hasHandledOauthStatus = useRef(false);
  useEffect(() => {
    if (oauthParams.status && !hasHandledOauthStatus.current) {
      hasHandledOauthStatus.current = true;

      if (oauthParams.status === 'connected') {
        toast.success('GitHub connected successfully');
        setOauthParams({ status: null });
      } else if (oauthParams.status === 'error') {
        toast.danger('Failed to connect to GitHub');
        setOauthParams({ status: null });
      }
    }
  }, [oauthParams, setOauthParams]);

  const handleConnect = () => {
    connectMutation.mutate(undefined, {
      onSuccess: ({ authUrl }) => {
        if (authUrl) {
          window.location.href = authUrl;
        }
      },
    });
  };

  const handleAnalyzeError = (error: ApiRequestError) => {
    if (
      error.code === ErrorCode.GITHUB_CONNECTION_REQUIRED ||
      error.code === ErrorCode.UNAUTHORIZED
    ) {
      return;
    }

    // The global validation message talks about a form this step doesn't have.
    const isRequestRejected =
      error.code === ErrorCode.VALIDATION_ERROR ||
      error.code === ErrorCode.BAD_REQUEST;

    showErrorToast(
      isRequestRejected
        ? { code: ErrorCode.INTERNAL_ERROR, message: error.message }
        : error,
      {
        duration:
          error.code === ErrorCode.RATE_LIMIT_EXCEEDED ? 10000 : undefined,
      },
    );
  };

  const handleAnalyze = (picks: GitHubRepo[]) => {
    const repoIds = picks.map((repo) => repo.id);
    const lastAttempt = lastAttemptRef.current;
    const isNewAttempt =
      repoIds.length !== lastAttempt.repoIds.length ||
      repoIds.some((id) => !lastAttempt.repoIds.includes(id));

    if (isNewAttempt) {
      lastAttemptRef.current = { key: crypto.randomUUID(), repoIds };
    }

    analyzeMutation.mutate(
      {
        idempotencyKey: lastAttemptRef.current.key,
        repos: picks.map((repo) => ({
          id: repo.id,
          fullName: repo.full_name,
        })),
      },
      {
        onSuccess: ({ id }) => router.push(`${ROUTES.RESUMES}/${id}`),
        onError: handleAnalyzeError,
      },
    );
  };

  const renderReconnectErrorState = (error: {
    code: string;
    message: string;
  }) => (
    <ErrorState
      image="/images/errors/broken-link.svg"
      title="Reconnect your GitHub account"
      error={error}
      onRetry={handleConnect}
      isRetrying={connectMutation.isPending}
      retryLabel="Reconnect GitHub"
    />
  );

  const renderSuspendedErrorState = (retry: {
    onRetry: () => void;
    isRetrying: boolean;
  }) => (
    <ErrorState
      image="/images/errors/paused-spool.svg"
      title="GitHub app is suspended"
      description="The TailorCV GitHub app is suspended on your account. Unsuspend it in your GitHub settings, then try again."
      action={
        <a
          href={GITHUB_APP_SETTINGS_URL}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ size: 'lg', variant: 'outline' })}
        >
          Open GitHub settings
        </a>
      }
      onRetry={retry.onRetry}
      isRetrying={retry.isRetrying}
    />
  );

  // Show loading state while checking connection status
  if (isLoadingConnection) {
    return (
      <GlobalLoading
        title="Checking your GitHub connection"
        description="This should only take a moment."
      />
    );
  }

  // No connection was saved for a suspended app, so retrying runs Connect again.
  if (oauthParams.status === 'app_suspended') {
    return renderSuspendedErrorState({
      onRetry: handleConnect,
      isRetrying: connectMutation.isPending,
    });
  }

  // If connected and we have repos, show the selection view
  // Note: connectionError with 404/502 means no connection found
  if (githubConnection && !connectionError) {
    if (reposError) {
      // Reconnecting can't unsuspend the app, so this only checks again.
      if (reposError.code === ErrorCode.GITHUB_APP_SUSPENDED) {
        return renderSuspendedErrorState({
          onRetry: () => refetchRepos(),
          isRetrying: isFetchingRepos,
        });
      }

      if (reposError.code === ErrorCode.GITHUB_CONNECTION_REQUIRED) {
        return renderReconnectErrorState(reposError);
      }

      return (
        <ErrorState
          image="/images/errors/unreached-repos.svg"
          title="We couldn’t load your repositories"
          error={reposError}
          onRetry={() => refetchRepos()}
          isRetrying={isFetchingRepos}
        />
      );
    }

    if (analyzeMutation.error?.code === ErrorCode.GITHUB_CONNECTION_REQUIRED) {
      return renderReconnectErrorState(analyzeMutation.error);
    }

    return (
      <GitHubRepoSelectionView
        repos={githubRepos ?? { total_count: 0, repositories: [] }}
        onAnalyze={handleAnalyze}
        isLoading={analyzeMutation.isPending}
        isReposLoading={isLoadingRepos}
      />
    );
  }

  // Show connect view if not connected
  return (
    <GitHubConnectView
      isConnecting={connectMutation.isPending}
      onConnect={handleConnect}
    />
  );
}
