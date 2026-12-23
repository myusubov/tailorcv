'use client';

import { useRef, useState } from 'react';

import { Flip, gsap, MOTION_OK, ScrollTrigger, useGSAP } from './gsap';
import { InProgressTag } from './in-progress-tag';
import { CLOTH_PRINT, TAILORING } from './landing-content';
import {
  LANDING_CONTAINER,
  LANDING_HEADING,
  LANDING_SECTION,
  LANDING_TEXT_LINK,
} from './landing-styles';
import { useFittedWidth } from './use-fitted-width';

const ORIGINAL = {
  headline: 'Full-Stack TypeScript Engineer | Next.js, Express',
  skills: TAILORING.skills.map((_, index) => index),
  projects: TAILORING.projects.map((_, index) => index),
  bullet:
    'Built a Next.js dashboard and a layered Express API for accounts and transactions.',
};

// On one column the postings sit above the sheet, so opening or closing one while
// the visitor is at the sheet would move the page under them.
const isSheetBesidePostings = () =>
  window.matchMedia('(min-width: 1024px)').matches;

/**
 * Renders the tailoring demo: picking a job re-orders one sample resume for it.
 * The lists re-render in their new order, so the reading order always matches
 * what is on screen; Flip animates the move.
 */
export function TailoringSection() {
  const rootRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLDivElement>(null);
  const noteRef = useRef<HTMLSpanElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const hasPickedRef = useRef(false);
  const [jobId, setJobId] = useState<string | null>(null);
  const [openJobId, setOpenJobId] = useState<string | null>(null);

  const job = TAILORING.jobs.find(({ id }) => id === jobId);
  const copy = job ?? ORIGINAL;

  const show = (nextId: string | null) => {
    if (sheetRef.current && window.matchMedia(MOTION_OK).matches) {
      flipStateRef.current = Flip.getState(
        sheetRef.current.querySelectorAll('[data-flip-id]'),
      );
    }
    setJobId(nextId);
  };

  const pick = (nextId: string | null) => {
    hasPickedRef.current = true;
    show(nextId);
    if (nextId !== null || isSheetBesidePostings()) setOpenJobId(nextId);
  };

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        ScrollTrigger.create({
          trigger: sheetRef.current,
          start: 'top 45%',
          once: true,
          onEnter: () => {
            if (hasPickedRef.current) return;
            const [{ id }] = TAILORING.jobs;
            show(id);
            if (isSheetBesidePostings()) setOpenJobId(id);
          },
        });
      });
    },
    { scope: rootRef },
  );

  useGSAP(
    () => {
      // "Show the original" has just removed itself, and keyboard focus with it.
      if (jobId === null && hasPickedRef.current) {
        noteRef.current?.focus({ preventScroll: true });
      }

      const state = flipStateRef.current;
      flipStateRef.current = null;
      const marks = gsap.utils.toArray<HTMLElement>(
        '[data-highlight]',
        rootRef.current,
      );
      if (!state) {
        marks.forEach((mark) => {
          mark.style.backgroundSize = '100% 62%';
        });
        return;
      }

      Flip.from(state, {
        duration: 0.85,
        ease: 'power3.inOut',
        stagger: 0.035,
        // Rows lift off the sheet while they change places.
        onStart: () => {
          gsap.fromTo(
            '[data-flip-id]',
            { boxShadow: '0 0 0 0 rgb(11 45 35 / 0)' },
            {
              boxShadow: '0 12px 22px -10px rgb(11 45 35 / 0.35)',
              duration: 0.35,
              yoyo: true,
              repeat: 1,
              repeatDelay: 0.12,
              clearProps: 'boxShadow',
            },
          );
        },
      });
      gsap.fromTo(
        '[data-tailor="rewritten"]',
        { clipPath: 'inset(-10% 100% -10% 0)' },
        {
          clipPath: 'inset(-10% 0% -10% 0)',
          duration: 0.8,
          delay: 0.3,
          stagger: 0.15,
          ease: 'power2.inOut',
          clearProps: 'clipPath',
        },
      );
      if (marks.length === 0) return;
      gsap.fromTo(
        marks,
        { backgroundSize: '0% 62%' },
        {
          backgroundSize: '100% 62%',
          duration: 0.4,
          delay: 0.25,
          stagger: 0.12,
          ease: 'power1.inOut',
        },
      );
    },
    { scope: rootRef, dependencies: [jobId] },
  );

  return (
    <section
      ref={rootRef}
      id="tailoring"
      aria-labelledby="tailoring-title"
      className={`${LANDING_SECTION} landing-mat landing-on-mat text-landing-chalk scroll-mt-16`}
    >
      <div
        className={`${LANDING_CONTAINER} grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)]`}
      >
        <div>
          <h2 id="tailoring-title" className={LANDING_HEADING}>
            One resume per job.
          </h2>
          <p className="text-landing-chalk-muted mt-6 max-w-[30rem] text-[1.125rem] leading-[1.55]">
            Paste a job description and TailorCV makes a new copy fitted to it.
            It works from the analysis it already has, so nothing is read from
            GitHub again.
          </p>
          <p className="mt-5">
            <InProgressTag />
          </p>

          <div className="mt-12 border-t-2 border-white/18">
            {TAILORING.jobs.map(({ id, title, posting }) => (
              <div key={id} className="border-b-2 border-white/18">
                <button
                  type="button"
                  aria-pressed={id === jobId}
                  onClick={() => pick(id)}
                  className={`block w-full py-4 text-left transition-colors ${id === jobId ? 'text-landing-tape' : 'text-landing-chalk/55 hover:text-landing-chalk'}`}
                >
                  <FittedTitle>{title}</FittedTitle>
                </button>
                <div
                  inert={id !== openJobId}
                  className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none ${id === openJobId ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}
                >
                  <p className="overflow-hidden text-[1.0625rem] leading-[1.6]">
                    <span className="block pb-6">
                      {posting.map((part) =>
                        typeof part === 'string' ? (
                          part
                        ) : (
                          <strong
                            key={part.mark}
                            className="text-landing-tape font-semibold"
                          >
                            {part.mark}
                          </strong>
                        ),
                      )}
                    </span>
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:pt-3">
          <div className="lg:sticky lg:top-24">
            <div
              ref={sheetRef}
              className="bg-landing-sheet text-landing-ink px-6 py-8 shadow-[0_40px_60px_-24px_rgb(0_0_0/0.5)] sm:px-10 sm:py-11"
            >
              <p className="landing-display text-4xl leading-none">
                {TAILORING.name}
              </p>
              <p className="mt-3 min-h-14 text-lg leading-snug font-semibold sm:min-h-0">
                <span
                  key={copy.headline}
                  data-tailor="rewritten"
                  className="inline-block"
                >
                  {copy.headline}
                </span>
              </p>

              <h3 className="mt-7 font-bold">Skills</h3>
              <ul className="mt-2 text-[0.9375rem]">
                {copy.skills.map((index, position) => {
                  const { group, items } = TAILORING.skills[index];
                  return (
                    <li
                      key={group}
                      data-flip-id={group}
                      className="bg-landing-sheet relative -mx-2 px-2 py-1"
                    >
                      <span className="font-semibold">{group}:</span>{' '}
                      {job && position < 2 ? (
                        <mark data-highlight>{items}</mark>
                      ) : (
                        items
                      )}
                    </li>
                  );
                })}
              </ul>

              <h3 className="mt-7 font-bold">Projects</h3>
              <ul className="mt-2 space-y-2 text-[0.9375rem]">
                {copy.projects.map((index) => {
                  const project = TAILORING.projects[index];
                  return (
                    <li
                      key={project.name}
                      data-flip-id={project.name}
                      className="bg-landing-sheet relative -mx-2 px-2 py-1.5"
                    >
                      <p>
                        <span className="font-semibold">{project.name}</span>{' '}
                        {project.description}
                      </p>
                      <p className="text-landing-ink-muted">{project.tech}</p>
                      {project.name === CLOTH_PRINT.project.name ? (
                        <p className="mt-1 min-h-[3.2em]">
                          <span
                            key={copy.bullet}
                            data-tailor="rewritten"
                            className="inline-block"
                          >
                            {copy.bullet}
                          </span>
                        </p>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </div>

            <p className="text-landing-chalk-muted mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
              <span ref={noteRef} tabIndex={-1}>
                {job
                  ? 'Same work, new order. No skill was added.'
                  : 'The resume as TailorCV first wrote it.'}
              </span>
              {job ? (
                <button
                  type="button"
                  onClick={() => pick(null)}
                  className={`${LANDING_TEXT_LINK} text-landing-chalk`}
                >
                  Show the original
                </button>
              ) : null}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Sets a job title to exactly the column's width by adjusting the letters, not the size. */
function FittedTitle({ children }: { children: string }) {
  const ref = useFittedWidth<HTMLSpanElement>();
  return (
    <span className="block overflow-hidden pb-[0.14em] text-[clamp(2rem,5vw,3.875rem)] leading-[1.02]">
      <span
        ref={ref}
        className="landing-display inline-block whitespace-nowrap"
      >
        {children}
      </span>
    </span>
  );
}
