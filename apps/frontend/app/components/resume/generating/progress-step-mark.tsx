import { Icon } from '@iconify/react';

import { DrawingLogo } from '@/app/components/ui/drawing-logo';
import type { ProgressStepState } from '@/lib/types/resumes';

const FADE =
  'transition-opacity duration-700 ease-in-out motion-reduce:transition-none';

/** Shows a step's state as a dot, the logo drawing itself, or a check, fading between them. */
export function ProgressStepMark({ state }: { state: ProgressStepState }) {
  return (
    // All three marks stay mounted in one cell, or they could not fade.
    <span className="grid size-10 shrink-0 place-items-center *:col-start-1 *:row-start-1">
      <span
        className={`border-border size-3 rounded-full border-2 ${FADE} ${state === 'waiting' ? '' : 'opacity-0'}`}
      />
      <span className={`${FADE} ${state === 'active' ? '' : 'opacity-0'}`}>
        <DrawingLogo className="size-8" />
      </span>
      <span
        className={`border-accent text-accent grid size-8 place-items-center rounded-full border ${FADE} ${state === 'done' ? '' : 'opacity-0'}`}
      >
        <Icon icon="lucide:check" className="size-4" />
      </span>
    </span>
  );
}
