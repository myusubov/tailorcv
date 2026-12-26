import { Card, Skeleton } from '@heroui/react';

import { ProjectGrid } from './project-grid';

const CARDS = [0, 1, 2];

/** Shows a skeleton of the project cards while the list loads. */
export function ProjectListLoading() {
  return (
    <>
      <p role="status" className="sr-only">
        Loading your projects
      </p>
      <ProjectGrid>
        {CARDS.map((card) => (
          <li key={card} aria-hidden="true">
            <Card className="h-full min-h-54 p-5">
              <Skeleton className="mt-1 mb-2 h-4 w-1/2 rounded-full" />
              <Skeleton className="h-2.5 w-11/12 rounded-full" />
              <Skeleton className="h-2.5 w-3/5 rounded-full" />
              <div className="mt-1 flex gap-1.5">
                <Skeleton className="h-5 w-16 rounded-full" />
                <Skeleton className="h-5 w-20 rounded-full" />
                <Skeleton className="h-5 w-14 rounded-full" />
              </div>
              <Skeleton className="mt-auto h-2.5 w-2/5 rounded-full" />
            </Card>
          </li>
        ))}
      </ProjectGrid>
    </>
  );
}
