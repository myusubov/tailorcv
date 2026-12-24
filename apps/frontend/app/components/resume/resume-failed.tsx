import { Button, buttonVariants, Spinner } from '@heroui/react';
import { useMutation } from '@tanstack/react-query';
import Link from 'next/link';
import { ErrorCode, RETRYABLE_FAILURE_REASONS } from 'shared';

import { ResumePageMain } from '@/app/components/resume/resume-page-main';
import { ROUTES } from '@/lib/config/constants';
import { resumeMutations } from '@/lib/queries/resumes.queries';
import type { GetResumeOutput } from '@/lib/types/resumes';
import { FRIENDLY_ERROR_MESSAGES } from '@/lib/utils/error-toast';

const GITHUB_INSTALLED_APPS_URL = 'https://github.com/settings/installations';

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
    <ResumePageMain>
      <div className="flex flex-col gap-4 p-6 sm:p-10">
        <h1 className="text-foreground text-2xl font-bold tracking-tight">
          We couldn’t make your resume
        </h1>
        <p className="text-muted max-w-prose leading-relaxed">{message}</p>
        {/* Any other failure is not about the repositories, so naming them would mislead. */}
        {isEveryRepoUnread && (
          <ul className="text-foreground flex flex-col gap-1 text-sm">
            {repositories.map((repository) => (
              <li key={repository.id} className="wrap-anywhere">
                {repository.repoFullName}
              </li>
            ))}
          </ul>
        )}
        {canRetry && (
          <div className="flex flex-wrap gap-3">
            {isAppSuspended && (
              <a
                href={GITHUB_INSTALLED_APPS_URL}
                target="_blank"
                rel="noreferrer"
                className={buttonVariants({ variant: 'secondary' })}
              >
                Open GitHub settings
              </a>
            )}
            {isEveryRepoUnread && (
              <Link
                href={`${ROUTES.ONBOARDING}?method=github`}
                className={buttonVariants()}
              >
                Choose other repositories
              </Link>
            )}
            <Button
              variant={isEveryRepoUnread ? 'secondary' : 'primary'}
              isPending={retryMutation.isPending}
              onPress={() => retryMutation.mutate()}
            >
              {({ isPending }) => (
                <>
                  {isPending && <Spinner color="current" size="sm" />}
                  Try again
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </ResumePageMain>
  );
}
