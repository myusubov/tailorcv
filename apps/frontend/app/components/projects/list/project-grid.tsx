import type { ReactNode } from 'react';

import { AddProjectTile } from './add-project-tile';

/** Lays out the Projects page. The list and its loading state share it, so nothing moves between them. */
export function ProjectGrid({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-foreground font-landing text-3xl font-bold tracking-tight">
        Projects
      </h1>

      <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        <li>
          <AddProjectTile />
        </li>
        {children}
      </ul>
    </main>
  );
}
