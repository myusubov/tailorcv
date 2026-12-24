import { cn, Skeleton } from '@heroui/react';

import { ResumePageMain } from '@/app/components/resume/resume-page-main';

// Each number is a word's length in characters.
const HEADLINE = [9, 10, 11, 4, 7];
const SUMMARY = [
  9, 9, 4, 5, 2, 10, 8, 3, 12, 6, 4, 7, 2, 5, 11, 3, 8, 6, 9, 2, 4, 10, 7, 3, 5,
  8,
];
const SKILLS = [
  [9, 10, 7, 6, 11, 5],
  [7, 6, 10, 4, 8, 6, 9],
  [6, 5, 10, 7],
];
const PROJECTS = [
  {
    name: [9, 6],
    stack: [10, 7, 6],
    bullets: [
      [5, 1, 8, 4, 7, 10, 3, 6, 9, 2, 5, 8],
      [8, 3, 6, 11, 2, 4, 9, 5, 7],
      [7, 9, 4, 6, 3, 10, 5, 2, 8, 6, 4],
    ],
  },
  {
    name: [7, 9],
    stack: [7, 10],
    bullets: [
      [6, 2, 9, 5, 11, 3, 7, 4, 8],
      [9, 4, 7, 2, 6, 10, 5, 3, 8, 7],
    ],
  },
];

function Words({
  lengths,
  className,
}: {
  lengths: number[];
  className?: string;
}) {
  return (
    <div className={cn('flex flex-wrap gap-x-1.5 gap-y-3 text-sm', className)}>
      {lengths.map((length, index) => (
        <Skeleton
          key={index}
          animationType="none"
          className="bg-border h-2.5 rounded-xs"
          style={{ width: `${length}ch` }}
        />
      ))}
    </div>
  );
}

function Section({
  label,
  children,
}: {
  label: number[];
  children: React.ReactNode;
}) {
  return (
    <div className="border-separator grid gap-x-8 gap-y-6 border-t pt-8 sm:grid-cols-[7rem_1fr]">
      <Words lengths={label} className="content-start text-base" />
      <div className="flex min-w-0 flex-col gap-8">{children}</div>
    </div>
  );
}

/**
 * Shows a resume with every word blocked out while the server reads the real one.
 * `not-found.tsx` keeps the same sheet, so change their sizes and padding together.
 */
export default function ResumeLoading() {
  return (
    <ResumePageMain>
      <p role="status" className="sr-only">
        Loading your resume
      </p>

      {/* As the parent Skeleton, the sheet runs one shimmer over all its words. */}
      <Skeleton
        animationType="shimmer"
        aria-hidden="true"
        className="bg-surface border-border flex flex-col gap-10 rounded-2xl border mask-[linear-gradient(to_bottom,black_60%,transparent)] p-6 motion-reduce:before:hidden sm:p-10"
      >
        <div className="flex flex-col gap-6">
          <Skeleton
            animationType="none"
            className="bg-border h-9 w-3/5 max-w-72 rounded-md"
          />
          <Words lengths={HEADLINE} className="text-base" />
          <Words lengths={SUMMARY} className="max-w-prose" />
        </div>

        <Section label={[6]}>
          <div className="flex flex-col gap-4">
            {SKILLS.map((skills, index) => (
              <Words key={index} lengths={skills} className="gap-x-4" />
            ))}
          </div>
        </Section>

        <Section label={[8]}>
          {PROJECTS.map((project, index) => (
            <div key={index} className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
                <Words lengths={project.name} className="text-lg" />
                <Words lengths={project.stack} className="gap-x-3 text-xs" />
              </div>
              {project.bullets.map((bullet, bulletIndex) => (
                <div key={bulletIndex} className="flex gap-3">
                  <Skeleton
                    animationType="none"
                    className="bg-border mt-0.5 size-1.5 shrink-0 rounded-full"
                  />
                  <Words lengths={bullet} className="min-w-0 flex-1" />
                </div>
              ))}
            </div>
          ))}
        </Section>
      </Skeleton>
    </ResumePageMain>
  );
}
