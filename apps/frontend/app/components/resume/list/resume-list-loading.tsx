import { Skeleton } from '@heroui/react';

import { ResumeGrid } from './resume-grid';

const CARDS = [0, 1, 2];

/** Shows a skeleton of the resume cards while the list loads. */
export function ResumeListLoading() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading your resumes
      </p>
      <ResumeGrid>
        {CARDS.map((card) => (
          <li key={card} aria-hidden="true">
            <div className="bg-surface flex aspect-170/220 flex-col gap-3 rounded-2xl p-[15%]">
              <Skeleton className="mb-2 h-5 w-3/4 rounded-full" />
              <Skeleton className="h-2.5 w-full rounded-full" />
              <Skeleton className="h-2.5 w-11/12 rounded-full" />
              <Skeleton className="h-2.5 w-3/5 rounded-full" />
            </div>
            {/* As tall as the name, status and date, so rows do not move when the cards arrive. */}
            <div className="flex h-18 flex-col gap-2.5 pt-4">
              <Skeleton className="h-3 w-3/5 rounded-full" />
              <Skeleton className="h-2.5 w-1/3 rounded-full" />
            </div>
          </li>
        ))}
      </ResumeGrid>
    </>
  );
}
