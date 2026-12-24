import { buttonVariants } from '@heroui/react';
import Link from 'next/link';

import { ResumePageMain } from '@/app/components/resume/resume-page-main';
import { ROUTES } from '@/lib/config/constants';

const EMPTY_SECTIONS = ['skills', 'projects'];

/**
 * Shown when the resume does not exist or belongs to another account. Keeps the
 * sheet from `loading.tsx` in place, so change their sizes and padding together.
 */
export default function ResumeNotFound() {
  return (
    <ResumePageMain>
      <div className="relative p-6 sm:p-10">
        <div
          aria-hidden="true"
          className="border-muted/50 pointer-events-none absolute inset-0 rounded-2xl border border-dashed mask-[linear-gradient(to_bottom,black_50%,transparent)]"
        />

        <div className="relative flex flex-col items-start gap-6">
          <h1 className="text-foreground text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            We couldn’t find this resume
          </h1>
          <p className="text-muted max-w-prose leading-relaxed text-pretty">
            It may have been deleted, or the link may be wrong. If you made it
            with another account, sign in with that one.
          </p>
          <Link href={ROUTES.RESUMES} className={buttonVariants()}>
            Go to your resumes
          </Link>
        </div>

        <div
          aria-hidden="true"
          className="mt-16 flex flex-col gap-28 mask-[linear-gradient(to_bottom,black,transparent)] pb-28"
        >
          {EMPTY_SECTIONS.map((section) => (
            <div
              key={section}
              className="border-separator border-b border-dashed"
            />
          ))}
        </div>
      </div>
    </ResumePageMain>
  );
}
