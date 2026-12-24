'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { ROUTES } from '@/lib/config/constants';

import { gsap, MOTION_OK, useGSAP } from './gsap';
import { CLOTH_PRINT, getBandStart, THREAD_BANDS } from './landing-content';
import { LANDING_BUTTON_TAPE, LANDING_CONTAINER } from './landing-styles';
import type { LoomScene } from './three/loom-scene';

/** `still` is a single finished frame, for people who prefer reduced motion. */
type SceneStatus = 'loading' | 'ready' | 'still' | 'unavailable';

const TITLE_LINES = ['Cut from', 'your code.', 'Fitted to', 'the job.'];

/**
 * Renders the landing hero: threads run from each source file and weave a cloth
 * resume. The files light up their lines in turn until a visitor picks one, and
 * the cloth can be grabbed and unpinned. Without WebGL the same resume shows as
 * a plain sheet.
 */
export function Hero() {
  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);
  const tagsRef = useRef<HTMLUListElement>(null);
  const tourRef = useRef<gsap.core.Timeline | null>(null);
  const hasPickedRef = useRef(false);
  const sceneRef = useRef<LoomScene | null>(null);
  const [status, setStatus] = useState<SceneStatus>('loading');
  const [activeBand, setActiveBand] = useState<number | null>(null);

  useEffect(() => {
    let isCancelled = false;

    // Three.js loads after the page is readable, so it never delays the headline.
    void import('./three/loom-scene')
      .then(({ createLoomScene }) => {
        const canvas = canvasRef.current;
        const anchor = anchorRef.current;
        const tags = tagsRef.current;
        if (isCancelled || !canvas || !anchor || !tags) return;

        const isStill = !window.matchMedia(MOTION_OK).matches;
        sceneRef.current = createLoomScene({
          canvas,
          anchor,
          tags: Array.from(tags.children) as HTMLElement[],
          fontFamily: getComputedStyle(anchor).fontFamily,
          isStill,
        });
        if (!sceneRef.current) setStatus('unavailable');
        else setStatus(isStill ? 'still' : 'ready');
      })
      .catch(() => setStatus('unavailable'));

    return () => {
      isCancelled = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, []);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.set('[data-hero="title"]', { autoAlpha: 1 });
        gsap
          .timeline({ defaults: { ease: 'expo.out' } })
          .fromTo(
            '[data-hero="line"]',
            { yPercent: 108 },
            { yPercent: 0, duration: 1.1, stagger: 0.09 },
          )
          // The headline starts loose and is taken in until it fits.
          .fromTo(
            '[data-hero="line"]',
            { fontVariationSettings: '"wdth" 122' },
            {
              fontVariationSettings: '"wdth" 86',
              duration: 1.3,
              stagger: 0.09,
              ease: 'power3.inOut',
              clearProps: 'fontVariationSettings',
            },
            0.15,
          )
          .fromTo(
            '[data-hero="intro"]',
            { autoAlpha: 0, y: 18 },
            { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.1 },
            0.7,
          )
          .fromTo(
            '[data-hero="tag"]',
            { autoAlpha: 0, scale: 0.6 },
            {
              autoAlpha: 1,
              scale: 1,
              duration: 0.55,
              stagger: 0.09,
              ease: 'back.out(1.8)',
            },
            0.9,
          );
      });
    },
    { scope: rootRef },
  );

  // `status` is a dependency so a file picked while the scene loads lights up too.
  useEffect(() => {
    sceneRef.current?.setFocus(activeBand);
  }, [activeBand, status]);

  // Each file lights up its lines in turn, which shows what the threads mean.
  useEffect(() => {
    if (status !== 'ready' || hasPickedRef.current) return;
    const tour = gsap.timeline({ delay: 5.2, repeat: -1, repeatDelay: 3 });
    THREAD_BANDS.forEach((_, band) => {
      tour
        .call(setActiveBand, [band], band * 2.1)
        .call(setActiveBand, [null], band * 2.1 + 1.7);
    });
    tourRef.current = tour;
    return () => {
      tour.kill();
    };
  }, [status]);

  const pickFile = (band: number) => {
    hasPickedRef.current = true;
    tourRef.current?.kill();
    setActiveBand(band);
  };

  return (
    <section
      ref={rootRef}
      aria-labelledby="hero-title"
      className="landing-mat landing-on-mat text-landing-chalk relative overflow-hidden"
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 size-full touch-pan-y touch-pinch-zoom select-none"
      />

      {/* Gaps between the text blocks let pointer events through to the canvas. */}
      <div
        className={`${LANDING_CONTAINER} pointer-events-none relative grid gap-y-14 pt-12 pb-16 sm:pt-16 lg:min-h-[min(calc(100svh-4rem),62rem)] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:py-14`}
      >
        <div className="lg:self-start">
          <h1
            id="hero-title"
            data-reveal
            data-hero="title"
            className="landing-display text-[clamp(3.75rem,min(7.7vw,12svh),7.5rem)] leading-[0.86]"
          >
            {TITLE_LINES.map((line) => (
              <span
                key={line}
                className="-mb-[0.14em] block overflow-hidden pb-[0.14em]"
              >
                <span data-hero="line" className="block whitespace-nowrap">
                  {line}{' '}
                </span>
              </span>
            ))}
          </h1>

          <p
            data-reveal
            data-hero="intro"
            className="text-landing-chalk pointer-events-auto mt-7 max-w-[27rem] text-[1.1875rem] leading-[1.45] lg:max-xl:max-w-[22rem]"
          >
            TailorCV reads up to three of your GitHub repositories and writes a
            resume from what’s actually in them. Then it fits a new copy to each
            job you apply for.
          </p>
          <div
            data-reveal
            data-hero="intro"
            className="pointer-events-auto mt-7 w-fit"
          >
            <Link
              href={ROUTES.REGISTER}
              className={`${LANDING_BUTTON_TAPE} inline-flex h-13 px-7 text-[1.0625rem]`}
            >
              Create your resume
            </Link>
          </div>
          <p
            data-reveal
            data-hero="intro"
            className="text-landing-chalk-muted mt-4"
          >
            Free, and private repositories work too.
          </p>
        </div>

        <figure className="relative mx-auto mr-0 w-[min(78%,19rem)] lg:mx-0 lg:mr-6 lg:w-[clamp(19rem,29.5vw,26.5rem)]">
          {/* A grid, so the flat resume fills the slot and can also outgrow it. */}
          <div ref={anchorRef} className="relative grid aspect-3/4 w-full">
            <SampleResume isVisible={status === 'unavailable'} />
          </div>

          <ul
            ref={tagsRef}
            aria-label="Files the sample resume was written from"
            className="mt-8 -ml-[28%] flex flex-wrap gap-2 lg:absolute lg:inset-0 lg:m-0 lg:block"
          >
            {THREAD_BANDS.map((band, index) => {
              const start = getBandStart(index);
              return (
                <li
                  key={band.file}
                  data-reveal
                  data-hero="tag"
                  className="pointer-events-auto lg:absolute lg:right-[calc(100%+clamp(3.5rem,14vw-5.5rem,7rem))] lg:-mt-3.5"
                  style={{ top: `${((start + band.end) / 2) * 100}%` }}
                >
                  <button
                    type="button"
                    onClick={() => pickFile(index)}
                    // Touch also fires enter and leave, which would clear the
                    // pick as soon as the finger lifts.
                    onPointerEnter={({ pointerType }) => {
                      if (pointerType !== 'touch') pickFile(index);
                    }}
                    onPointerLeave={({ pointerType }) => {
                      if (pointerType !== 'touch') setActiveBand(null);
                    }}
                    onFocus={() => pickFile(index)}
                    onBlur={() => setActiveBand(null)}
                    className={`${activeBand !== null && activeBand !== index ? 'opacity-45' : ''} bg-landing-chalk font-landing-mono text-landing-ink flex h-7 cursor-default items-center gap-2 rounded-[3px] pr-2.5 pl-2 text-[0.78125rem] whitespace-nowrap shadow-[0_2px_0_rgb(0_0_0/0.22)] transition-opacity duration-300`}
                  >
                    <span
                      aria-hidden="true"
                      className="size-2.5 rounded-full"
                      style={{ backgroundColor: band.color }}
                    />
                    {band.file}
                    <span className="sr-only">: {band.wrote}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          <figcaption
            data-reveal
            data-hero="intro"
            className="text-landing-chalk-muted mt-5 -ml-[28%] text-sm lg:mt-7 lg:ml-0 lg:text-center"
          >
            {status === 'ready'
              ? 'Pick a file, grab the cloth, or pull a pin. '
              : null}
            Sample resume.
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

/** The cloth's text as real markup: read by screen readers, and shown when the 3D scene can't run. */
function SampleResume({ isVisible }: { isVisible: boolean }) {
  const { name, contact, headline, summary, skills, project } = CLOTH_PRINT;

  return (
    <div
      className={
        isVisible
          ? 'bg-landing-sheet text-landing-ink p-7 text-[0.8125rem] leading-normal shadow-2xl'
          : 'sr-only'
      }
    >
      <p className="text-xl font-bold">{name}</p>
      <p>{contact}</p>
      <p className="mt-3 text-base font-semibold">{headline}</p>
      <p>{summary}</p>
      <p className="mt-3 font-bold">Skills</p>
      <ul>
        {skills.map(({ group, items }) => (
          <li key={group}>
            {group}: {items}
          </li>
        ))}
      </ul>
      <p className="mt-3 font-bold">Projects</p>
      <p>
        {project.name}, {project.tech}
      </p>
      <ul className="list-disc pl-4">
        {project.bullets.map((bullet) => (
          <li key={bullet}>{bullet}</li>
        ))}
      </ul>
    </div>
  );
}
