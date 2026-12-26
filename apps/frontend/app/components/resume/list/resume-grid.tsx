import type { ReactNode } from 'react';

import { NewResumeTile } from './new-resume-tile';

/** Lays out the Resumes page. The list and its loading state share it, so nothing moves between them. */
export function ResumeGrid({ children }: { children: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10">
      <h1 className="text-foreground font-landing text-3xl font-bold tracking-tight">
        Resumes
      </h1>

      <ul className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
        <li>
          <NewResumeTile />
        </li>
        {children}
      </ul>
    </main>
  );
}
