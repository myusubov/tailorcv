import type { ReactNode } from 'react';

import { LANDING_HEADING } from './landing-styles';

/** Marks a feature that is planned but not built yet; remove each use as the feature ships. */
export function InProgressTag() {
  return (
    <span className="inline-flex shrink-0 items-center rounded-full border border-dashed border-landing-ink-muted/60 px-2.5 py-0.5 text-[0.8125rem] font-medium text-landing-ink-muted">
      In progress
    </span>
  );
}

/** Renders a section heading followed by the In progress tag, kept outside the heading's accessible name. */
export function InProgressHeading({
  id,
  children,
}: {
  id: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <h2 id={id} className={LANDING_HEADING}>
        {children}
      </h2>
      <InProgressTag />
    </div>
  );
}
