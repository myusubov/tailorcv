import { ProgressStepMark } from '@/app/components/resume/generating/progress-step-mark';
import type { ProgressStepState } from '@/lib/types/resumes';

type ProgressStepProps = {
  title: string;
  state: ProgressStepState;
  hasNext?: boolean;
  children: React.ReactNode;
};

/** Shows one step of the progress list. Render it inside a list, as it is a list item. */
export function ProgressStep({
  title,
  state,
  hasNext = false,
  children,
}: ProgressStepProps) {
  return (
    <li
      aria-current={state === 'active' ? 'step' : undefined}
      className="flex gap-5"
    >
      <div
        aria-hidden="true"
        className={`flex flex-col items-center gap-2 ${hasNext ? 'pb-2' : ''}`}
      >
        <ProgressStepMark state={state} />
        {hasNext && <span className="bg-border min-h-8 w-px flex-1" />}
      </div>

      <div
        className={`flex min-w-0 flex-col gap-1 pt-1.5 transition-opacity duration-700 ease-in-out motion-reduce:transition-none ${hasNext ? 'pb-10' : ''} ${state === 'active' ? '' : 'opacity-70'}`}
      >
        <p className="text-foreground text-lg font-medium">
          {title}
          {state === 'done' && <span className="sr-only"> (done)</span>}
        </p>
        <div className="text-muted flex flex-col gap-0.5">{children}</div>
      </div>
    </li>
  );
}
