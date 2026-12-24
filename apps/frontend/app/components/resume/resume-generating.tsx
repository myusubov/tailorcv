import { Spinner } from '@heroui/react';
import { Icon } from '@iconify/react';

import { ResumePageMain } from '@/app/components/resume/resume-page-main';
import { useResumeStream } from '@/lib/hooks/use-resume-stream';
import type { GetResumeOutput } from '@/lib/types/resumes';

type ResumeGeneratingProps = {
  id: string;
  repositories: GetResumeOutput['repositories'];
};

/** Render only while the resume is `GENERATING`: mounting it opens the stream. */
export function ResumeGenerating({ id, repositories }: ResumeGeneratingProps) {
  const { progress, isDisconnected } = useResumeStream(id);
  const stage = progress?.stage;
  // A reused analysis covers only the repositories that were read last time.
  const shownRepositories = progress?.reusedAnalysis
    ? repositories.filter((repository) => repository.status === 'ANALYZED')
    : repositories;

  return (
    <ResumePageMain>
      <div className="flex flex-col gap-8 p-6 sm:p-10">
        <div className="flex items-center gap-3">
          {!stage && <Spinner aria-hidden="true" />}
          <h1 className="text-foreground text-2xl font-bold tracking-tight">
            Making your resume
          </h1>
        </div>

        <p role="status" className="sr-only">
          {stage === 'reading' && 'Reading your repositories'}
          {stage === 'writing' && 'Writing your resume'}
        </p>

        {isDisconnected && (
          <p role="status" className="text-muted text-sm">
            Live updates stopped. We’re still checking on your resume.
          </p>
        )}

        {stage && (
          <ol className="flex flex-col gap-6">
            <Stage
              title={
                progress?.reusedAnalysis
                  ? 'Repositories already analyzed'
                  : 'Reading your repositories'
              }
              state={stage === 'reading' ? 'active' : 'done'}
            >
              <ul className="text-muted flex flex-col gap-1 text-sm">
                {shownRepositories.map((repository) => (
                  <li key={repository.id} className="wrap-anywhere">
                    {repository.repoFullName}
                  </li>
                ))}
              </ul>
            </Stage>
            <Stage
              title="Writing your resume"
              state={stage === 'writing' ? 'active' : 'waiting'}
            />
          </ol>
        )}
      </div>
    </ResumePageMain>
  );
}

type StageProps = {
  title: string;
  state: 'waiting' | 'active' | 'done';
  children?: React.ReactNode;
};

function Stage({ title, state, children }: StageProps) {
  return (
    <li
      aria-current={state === 'active' ? 'step' : undefined}
      className="flex gap-3"
    >
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center"
      >
        {state === 'done' && (
          <Icon icon="lucide:check" className="text-success size-5" />
        )}
        {state === 'active' && <Spinner size="sm" />}
        {state === 'waiting' && (
          <span className="border-border size-3 rounded-full border-2" />
        )}
      </span>
      <div className="flex min-w-0 flex-col gap-2">
        <p
          className={
            state === 'waiting' ? 'text-muted' : 'text-foreground font-medium'
          }
        >
          {title}
          {state === 'done' && <span className="sr-only"> (done)</span>}
        </p>
        {children}
      </div>
    </li>
  );
}
