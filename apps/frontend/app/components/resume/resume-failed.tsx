import { buttonVariants } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { ErrorCode, RETRYABLE_FAILURE_REASONS } from 'shared';

import { ErrorState } from '@/app/components/ui/error-state';
import { ROUTES } from '@/lib/config/constants';
import { GITHUB_APP_SETTINGS_URL } from '@/lib/constants/github';
import { resumeMutations } from '@/lib/queries/resumes.queries';
import type { GetResumeOutput } from '@/lib/types/resumes';
import { FRIENDLY_ERROR_MESSAGES } from '@/lib/utils/error-toast';

const INTERNAL_ERROR_MESSAGE =
  'We couldn’t write your resume because of a problem on our side. There’s nothing you need to change. You can try again.';

const NOT_RETRYABLE_MESSAGE = 'This resume can’t be retried.';

const FAILURE_MESSAGES: Partial<Record<string, string>> = {
  [ErrorCode.INTERNAL_ERROR]: INTERNAL_ERROR_MESSAGE,
  [ErrorCode.SERVICE_UNAVAILABLE]:
    'Something went wrong while creating your resume. This is usually temporary, so wait a moment and try again.',
  [ErrorCode.GITHUB_APP_SUSPENDED]:
    'The TailorCV GitHub app is suspended on your account. Unsuspend it in your GitHub settings, then try again.',
  [ErrorCode.GITHUB_REPO_ANALYSIS_FAILED]:
    'We couldn’t read these repositories. They may be empty, deleted, or no longer shared with the TailorCV GitHub app.',
  [ErrorCode.GITHUB_CONNECTION_REQUIRED]:
    FRIENDLY_ERROR_MESSAGES[ErrorCode.GITHUB_CONNECTION_REQUIRED],
};

type ResumeFailedProps = {
  id: string;
  failureReason: GetResumeOutput['failureReason'];
  repositories: GetResumeOutput['repositories'];
};

/** Shows why generation failed, with the actions that reason allows. */
export function ResumeFailed({
  id,
  failureReason,
  repositories,
}: ResumeFailedProps) {
  const retryMutation = useMutation(resumeMutations.retry(id));

  const canRetry = RETRYABLE_FAILURE_REASONS.some(
    (reason) => reason === failureReason,
  );
  const isAppSuspended = failureReason === ErrorCode.GITHUB_APP_SUSPENDED;
  const isEveryRepoUnread =
    failureReason === ErrorCode.GITHUB_REPO_ANALYSIS_FAILED;

  const message =
    FAILURE_MESSAGES[failureReason ?? ''] ?? NOT_RETRYABLE_MESSAGE;

  return (
    <main>
      <ErrorState
        placement="page"
        image="/images/errors/snapped-thread.svg"
        title="We couldn’t make your resume"
        description={message}
        details={
          // Any other failure is not about the repositories, so naming them would mislead.
          isEveryRepoUnread && (
            <ul className="bg-default text-foreground flex flex-col gap-1 rounded-xl px-4 py-3 text-center text-sm">
              {repositories.map((repository) => (
                <li key={repository.id} className="wrap-anywhere">
                  {repository.repoFullName}
                </li>
              ))}
            </ul>
          )
        }
        action={
          isAppSuspended ? (
            <a
              href={GITHUB_APP_SETTINGS_URL}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ size: 'lg', variant: 'outline' })}
            >
              Open GitHub settings
            </a>
          ) : isEveryRepoUnread ? (
            <Link
              href={ROUTES.ONBOARDING}
              className={buttonVariants({ size: 'lg' })}
            >
              Choose other repositories
            </Link>
          ) : null
        }
        onRetry={canRetry ? () => retryMutation.mutate() : undefined}
        isRetrying={retryMutation.isPending}
        retryVariant={isEveryRepoUnread ? 'outline' : 'primary'}
      />
    </main>
  );
}
