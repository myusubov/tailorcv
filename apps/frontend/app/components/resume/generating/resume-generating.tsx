import { ProgressStep } from '@/app/components/resume/generating/progress-step';
import { BrandLockup } from '@/app/components/ui/brand-lockup';
import { useResumeStream } from '@/lib/hooks/use-resume-stream';
import type {
  GetResumeOutput,
  ProgressStepState,
  ResumeProgress,
} from '@/lib/types/resumes';

type ResumeGeneratingProps = {
  id: string;
  repositories: GetResumeOutput['repositories'];
};

/** Render only while the resume is `GENERATING`: mounting it opens the stream. */
export function ResumeGenerating({ id, repositories }: ResumeGeneratingProps) {
  const { progress, isDisconnected } = useResumeStream(id);
  const stage = progress?.stage;
  const isAnalysisReused = progress?.reusedAnalysis ?? false;
  // A reused analysis covers only the repositories that were read last time.
  const shownRepositories = isAnalysisReused
    ? repositories.filter((repository) => repository.status === 'ANALYZED')
    : repositories;

  return (
    <main className="bg-background flex min-h-svh flex-col px-5 py-8 sm:px-10 lg:py-10">
      <BrandLockup />
      <h1 className="sr-only">Making your resume</h1>
      <p role="status" className="sr-only">
        {!stage && 'Getting your repositories'}
        {stage === 'reading' && 'Reading your code'}
        {stage === 'writing' && 'Writing your resume'}
      </p>

      <div className="mx-auto flex max-w-sm flex-1 flex-col justify-center py-14">
        <ol className="flex flex-col">
          <ProgressStep
            title="Getting your repositories"
            state={stage ? 'done' : 'active'}
            hasNext
          >
            <ul className="flex flex-col gap-0.5">
              {shownRepositories.map((repository) => (
                <li key={repository.id} className="wrap-anywhere">
                  {repository.repoFullName}
                </li>
              ))}
            </ul>
          </ProgressStep>
          <ProgressStep
            title={isAnalysisReused ? 'Code already read' : 'Reading your code'}
            state={getReadingState(stage)}
            hasNext
          >
            <span>
              {isAnalysisReused
                ? 'Using what we found last time'
                : 'Finding what you built'}
            </span>
          </ProgressStep>
          <ProgressStep
            title="Writing your resume"
            state={stage === 'writing' ? 'active' : 'waiting'}
          >
            <span>It opens here when it’s ready</span>
          </ProgressStep>
        </ol>
      </div>

      {isDisconnected && (
        <p role="status" className="text-muted text-center text-sm">
          Live updates stopped. We’re still checking on your resume.
        </p>
      )}
    </main>
  );
}

function getReadingState(
  stage: ResumeProgress['stage'] | undefined,
): ProgressStepState {
  if (!stage) return 'waiting';
  return stage === 'reading' ? 'active' : 'done';
}
