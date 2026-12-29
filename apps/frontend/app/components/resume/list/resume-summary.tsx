import { useState } from 'react';

import { RelativeTime } from '@/app/components/ui/relative-time';
import type { ResumeListItem } from '@/lib/types/resumes';

import { PagePreview } from './page-preview';

const TIME_LABELS: Record<ResumeListItem['status'], string> = {
  GENERATING: 'Generating, updated',
  READY: 'Edited',
  FAILED: 'Failed',
};

type ResumeSummaryProps = {
  resume: ResumeListItem | undefined;
  showName?: boolean;
};

/**
 * Shows which resume a dialog is about. `resume` is read on mount only, so it
 * stays on screen while the dialog closes, after a deletion drops it.
 */
export function ResumeSummary({ resume, showName }: ResumeSummaryProps) {
  const [shown] = useState(resume);
  if (!shown) return null;

  const { name, headline, status, updatedAt } = shown;

  return (
    <div className="bg-surface-secondary flex items-center gap-3 rounded-xl p-2.5">
      {/* Drawn at card size and then shrunk, so its text keeps its proportions. */}
      <span className="h-[5.1875rem] w-16 shrink-0 overflow-hidden">
        <span className="block w-44 origin-top-left scale-[0.3636]">
          <PagePreview headline={headline} status={status} />
        </span>
      </span>
      <div className="min-w-0 text-left text-[0.8125rem]">
        {showName && (
          <p className="text-foreground truncate text-[0.9375rem] font-semibold">
            {name}
          </p>
        )}
        {headline && <p className="text-foreground truncate">{headline}</p>}
        <p className="text-muted truncate">
          {TIME_LABELS[status]} <RelativeTime date={updatedAt} />
        </p>
      </div>
    </div>
  );
}
