'use client';

import { useRef, useState } from 'react';

import { getReorderOffsets } from './get-reorder-offsets';
import { gsap, ScrollTrigger, useGSAP } from './gsap';
import { TAILORING } from './landing-content';

const HEADER_OFFSET = 88;

// Pinning needs room for the whole scene; shorter or narrower screens get the toggle instead.
// The toggle's arbitrary media-query hidden class repeats PINNED_QUERY and must stay in sync with it.
const PINNED_QUERY =
  '(min-width: 1024px) and (min-height: 720px) and (prefers-reduced-motion: no-preference)';
const TOGGLE_QUERY = '(max-width: 1023px), (max-height: 719px)';

const VERSION_OPTIONS = [
  { label: 'Original', tailored: false },
  { label: 'Tailored for this job', tailored: true },
];

function getStackOffsets({
  list,
  items,
  toOrder,
}: {
  list: Element;
  items: HTMLElement[];
  toOrder: number[];
}) {
  return getReorderOffsets({
    heights: items.map((item) => item.offsetHeight),
    gap: parseFloat(getComputedStyle(list).rowGap) || 0,
    toOrder,
  });
}

// Every tween is a fromTo, so invalidating the timeline after a resize re-measures without drifting.
function buildTailoringTimeline(root: HTMLElement) {
  const q = gsap.utils.selector(root);
  const [skillList] = q('[data-tailor="skills"]');
  const [projectList] = q('[data-tailor="projects"]');
  const skills = q('[data-tailor="skill"]') as HTMLElement[];
  const projects = q('[data-tailor="project"]') as HTMLElement[];

  const timeline = gsap.timeline({
    paused: true,
    defaults: { ease: 'power2.inOut' },
  });

  q('[data-tailor="mark"]').forEach((mark, index) => {
    timeline.fromTo(
      mark,
      { backgroundSize: '0% 62%' },
      { backgroundSize: '100% 62%', duration: 0.5, ease: 'power1.inOut' },
      index * 0.4,
    );
  });

  return timeline
    .fromTo(
      q('[data-tailor="strike"]'),
      { scaleX: 0 },
      { scaleX: 1, duration: 0.5 },
      2.2,
    )
    .fromTo(
      q('[data-tailor="headline-original"]'),
      { autoAlpha: 1, y: 0 },
      { autoAlpha: 0, y: -8, duration: 0.5 },
      2.8,
    )
    .fromTo(
      q('[data-tailor="headline-tailored"]'),
      { autoAlpha: 0, y: 8 },
      { autoAlpha: 1, y: 0, duration: 0.5 },
      3,
    )
    .fromTo(
      skills,
      { y: 0 },
      {
        y: (index: number) =>
          getStackOffsets({
            list: skillList,
            items: skills,
            toOrder: TAILORING.skillsTailoredOrder,
          })[index],
        duration: 1,
      },
      3.3,
    )
    .fromTo(
      projects,
      { y: 0 },
      {
        y: (index: number) =>
          getStackOffsets({
            list: projectList,
            items: projects,
            toOrder: TAILORING.projectsTailoredOrder,
          })[index],
        duration: 1,
      },
      3.6,
    )
    .fromTo(
      q('[data-tailor="bullet-original"]'),
      { autoAlpha: 1 },
      { autoAlpha: 0, duration: 0.4 },
      4.1,
    )
    .fromTo(
      q('[data-tailor="bullet-tailored"]'),
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.5 },
      4.3,
    )
    .fromTo(
      q('[data-tailor="ghost"]'),
      { autoAlpha: 0, x: 0, y: 0 },
      { autoAlpha: 1, x: 14, y: 14, duration: 0.7 },
      4.7,
    )
    .fromTo(
      q('[data-tailor="badge"]'),
      { autoAlpha: 0, scale: 0.92 },
      { autoAlpha: 1, scale: 1, duration: 0.4 },
      4.9,
    )
    .fromTo(
      q('[data-tailor="caption-original"]'),
      { autoAlpha: 1 },
      { autoAlpha: 0, duration: 0.3 },
      4.9,
    )
    .fromTo(
      q('[data-tailor="caption-tailored"]'),
      { autoAlpha: 0 },
      { autoAlpha: 1, duration: 0.4 },
      5.1,
    );
}

/**
 * Shows a sample resume being fitted to a sample job description. On wide
 * screens with motion allowed the scene pins and follows the scroll; otherwise
 * an Original/Tailored toggle plays the same change. Re-ordering moves items
 * with transforms only, so the reading order never changes.
 */
export function TailoringScene() {
  const rootRef = useRef<HTMLDivElement>(null);
  const toggleTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const reduceMotionRef = useRef(false);
  const isTailoredRef = useRef(false);
  const [isTailored, setIsTailored] = useState(false);

  const { contextSafe } = useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();

      mm.add(
        {
          pinned: PINNED_QUERY,
          toggle: TOGGLE_QUERY,
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { pinned, reduceMotion } = context.conditions as {
            pinned: boolean;
            reduceMotion: boolean;
          };
          const timeline = buildTailoringTimeline(root);

          if (pinned) {
            ScrollTrigger.create({
              trigger: root.querySelector('[data-tailor="stage"]'),
              start: `top top+=${HEADER_OFFSET}`,
              end: () => `+=${Math.round(window.innerHeight * 1.4)}`,
              pin: true,
              scrub: 0.8,
              animation: timeline,
              invalidateOnRefresh: true,
              anticipatePin: 1,
            });
            return;
          }

          reduceMotionRef.current = reduceMotion;
          timeline.progress(isTailoredRef.current ? 1 : 0);
          toggleTimelineRef.current = timeline;

          const observer = new ResizeObserver(() => {
            const progress = timeline.progress();
            timeline.invalidate().progress(0).progress(progress);
          });
          observer.observe(root);

          return () => {
            observer.disconnect();
            toggleTimelineRef.current = null;
          };
        },
      );

      void document.fonts.ready.then(() => ScrollTrigger.refresh());

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  function showVersion(tailored: boolean) {
    isTailoredRef.current = tailored;
    setIsTailored(tailored);

    const timeline = toggleTimelineRef.current;
    if (!timeline) return;

    if (reduceMotionRef.current) {
      timeline.progress(tailored ? 1 : 0);
      return;
    }

    // Tweens made after mount are only cleaned up on unmount inside contextSafe.
    contextSafe(() => {
      timeline.tweenTo(tailored ? timeline.duration() : 0, {
        duration: 1.4,
        ease: 'power2.inOut',
      });
    })();
  }

  return (
    <div ref={rootRef}>
      <div
        data-tailor="stage"
        className="landing-grid-paper border border-landing-rule p-5 sm:p-8 lg:p-10"
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-10">
          <article
            aria-labelledby="sample-job-title"
            className="self-start border border-landing-rule bg-landing-sheet p-6 lg:col-span-5"
          >
            <p className="text-sm text-landing-ink-muted">
              Sample job description
            </p>
            <h3
              id="sample-job-title"
              className="mt-1 text-xl font-semibold text-landing-ink"
            >
              {TAILORING.job.title}
            </h3>
            <p className="mt-4 text-[0.9375rem] leading-[1.75] text-landing-ink">
              {TAILORING.job.segments.map((segment) =>
                typeof segment === 'string' ? (
                  segment
                ) : (
                  <mark
                    key={segment.highlight}
                    data-highlight
                    data-tailor="mark"
                  >
                    {segment.highlight}
                  </mark>
                ),
              )}
            </p>
          </article>

          <div className="lg:col-span-7">
            <div
              role="group"
              aria-label="Resume version"
              className="mb-5 inline-flex rounded-md border border-landing-rule bg-landing-sheet p-1 [@media(min-width:1024px)_and_(min-height:720px)_and_(prefers-reduced-motion:no-preference)]:hidden"
            >
              {VERSION_OPTIONS.map((option) => (
                <button
                  key={option.label}
                  type="button"
                  aria-pressed={isTailored === option.tailored}
                  onClick={() => showVersion(option.tailored)}
                  className="rounded-[4px] px-3 py-1.5 text-sm font-semibold text-landing-ink-muted transition-colors aria-pressed:bg-landing-ink aria-pressed:text-white"
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div className="relative mr-3.5 mb-3.5">
              <div
                data-tailor="ghost"
                aria-hidden="true"
                className="invisible absolute inset-0 border border-landing-rule bg-landing-sheet opacity-0"
              />
              <div className="relative border border-landing-rule bg-landing-sheet p-6 text-sm leading-[1.55] text-landing-ink">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-semibold">{TAILORING.name}</p>
                  <span
                    data-tailor="badge"
                    aria-hidden="true"
                    className="invisible rounded-full bg-landing-highlight px-2.5 py-0.5 text-[0.8125rem] font-semibold opacity-0"
                  >
                    Tailored copy
                  </span>
                </div>

                <div className="mt-2 grid">
                  <p
                    data-tailor="headline-original"
                    className="relative col-start-1 row-start-1 self-start text-base leading-snug font-bold"
                  >
                    {TAILORING.headline.original}
                    <span
                      data-tailor="strike"
                      aria-hidden="true"
                      className="absolute top-1/2 left-0 h-[2px] w-full origin-left bg-landing-ink"
                      style={{ transform: 'rotate(-1deg) scaleX(0)' }}
                    />
                  </p>
                  <p
                    data-tailor="headline-tailored"
                    aria-hidden="true"
                    className="invisible col-start-1 row-start-1 self-start text-base leading-snug font-bold opacity-0"
                  >
                    {TAILORING.headline.tailored}
                  </p>
                </div>

                <p className="mt-5 font-semibold">Skills</p>
                <ul data-tailor="skills" className="mt-1.5 flex flex-col gap-1">
                  {TAILORING.skills.map((skill) => (
                    <li key={skill.group} data-tailor="skill">
                      <span className="font-medium">{skill.group}:</span>{' '}
                      <span className="text-landing-ink-muted">{skill.items}</span>
                    </li>
                  ))}
                </ul>

                <p className="mt-5 font-semibold">Projects</p>
                <ul
                  data-tailor="projects"
                  className="mt-1.5 flex flex-col gap-3"
                >
                  {TAILORING.projects.map((project) => (
                    <li key={project.name} data-tailor="project">
                      <p>
                        <span className="font-medium">{project.name}</span>{' '}
                        <span className="text-landing-ink-muted">
                          {project.description}
                        </span>
                      </p>
                      <p className="text-[0.8125rem] text-landing-ink-muted">
                        {project.tech}
                      </p>
                      {project.bullet ? (
                        <div className="mt-1 grid">
                          <p
                            data-tailor="bullet-original"
                            className="col-start-1 row-start-1 pl-3 -indent-3"
                          >
                            – {project.bullet.original}
                          </p>
                          <p
                            data-tailor="bullet-tailored"
                            aria-hidden="true"
                            className="invisible col-start-1 row-start-1 pl-3 -indent-3 opacity-0"
                          >
                            – {project.bullet.tailored}
                          </p>
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 grid text-[0.9375rem] text-landing-ink lg:mt-8">
          <p data-tailor="caption-original" className="col-start-1 row-start-1">
            Your resume as TailorCV first wrote it.
          </p>
          <p
            data-tailor="caption-tailored"
            aria-hidden="true"
            className="invisible col-start-1 row-start-1 opacity-0"
          >
            A new resume, not an edit. Your original stays as it was.
          </p>
        </div>
      </div>

      <p className="sr-only">
        In the tailored copy the headline becomes “{TAILORING.headline.tailored}”,
        Backend and Databases move to the top of the skills, status-ping moves
        above pixel-board, and the ledger-app bullet stresses the TypeScript API
        and PostgreSQL models. It is saved as a new resume, and the original
        stays as it was.
      </p>
    </div>
  );
}
