import Link from 'next/link';

import { ROUTES } from '@/lib/config/constants';

import {
  LANDING_BODY,
  LANDING_BUTTON,
  LANDING_CONTAINER,
  LANDING_TEXT_LINK,
} from './landing-styles';

// The two halves of the TailorCV jacket mark, from public/brand/tailorcv-mark-primary.svg.
const MARK_PATHS = [
  'M346 282H439L603 378V483H418V557L552 616V972L374 865C367 861 363 854 363 846V606L317 566C309 559 304 549 304 539V327C304 302 323 282 346 282Z',
  'M908 282H787L632 378V483H816V557L684 616V972L879 865C886 861 890 854 890 846V606L936 566C944 559 949 549 949 539V327C949 302 931 282 908 282Z',
];

/** Renders the closing call to action, with the logo drawn as an uncut pattern piece. */
export function FinalCta() {
  return (
    <section
      aria-labelledby="cta-title"
      className="landing-grid-paper border-t border-landing-rule"
    >
      <div
        className={`${LANDING_CONTAINER} grid gap-12 py-24 lg:grid-cols-12 lg:items-center lg:py-32`}
      >
        <div className="lg:col-span-7">
          <h2
            id="cta-title"
            className="landing-display text-[clamp(2.25rem,5vw,4rem)] leading-[1] text-landing-ink"
          >
            Your repositories are the first draft.
          </h2>
          <p className={`${LANDING_BODY} mt-6 max-w-[34rem]`}>
            Free, with no plans to choose from. Connect GitHub, pick up to three
            repositories and get your first resume.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link
              href={ROUTES.REGISTER}
              className={`${LANDING_BUTTON} inline-flex h-12 px-6 text-base`}
            >
              Create your resume
            </Link>
            <Link href={ROUTES.LOGIN} className={LANDING_TEXT_LINK}>
              Sign in
            </Link>
          </div>
        </div>

        <div className="hidden lg:col-span-5 lg:flex lg:justify-end">
          <svg
            aria-hidden="true"
            viewBox="242 242 770 770"
            className="size-72 text-landing-ink-muted"
          >
            {MARK_PATHS.map((path) => (
              <path
                key={path}
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth={1.5}
                strokeDasharray="7 6"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        </div>
      </div>
    </section>
  );
}
