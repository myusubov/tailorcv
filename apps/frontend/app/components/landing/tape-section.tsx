'use client';

import { useRef, useState } from 'react';

import { Draggable, gsap, MOTION_OK, ScrollTrigger, useGSAP } from './gsap';
import { MEASUREMENTS } from './landing-content';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_HEADING,
} from './landing-styles';

/** Inches between two measurements on the tape, and the width of one inch. */
const INCHES_PER_STOP = 5;
const INCH = 88;
const STOP_WIDTH = INCHES_PER_STOP * INCH;
const TAIL_INCHES = 24;
const TOTAL_INCHES = MEASUREMENTS.length * INCHES_PER_STOP + TAIL_INCHES;

function pullTape({ tape, index }: { tape: HTMLElement; index: number }) {
  const draggable = Draggable.get(tape);
  gsap.to(tape, {
    x: -index * STOP_WIDTH,
    duration: window.matchMedia(MOTION_OK).matches ? 0.75 : 0,
    ease: 'back.out(1.25)',
    overwrite: 'auto',
    onUpdate: () => {
      draggable?.update();
    },
  });
}

/**
 * Renders the analyzer's measurements on a tape measure. Scrolling pulls the tape
 * from one reading to the next until the visitor drags it or picks a reading.
 */
export function TapeSection() {
  const rootRef = useRef<HTMLElement>(null);
  const tapeRef = useRef<HTMLDivElement>(null);
  const isHandledRef = useRef(false);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  const [isAnnounced, setIsAnnounced] = useState(false);
  const reading = MEASUREMENTS[active];

  const takeOver = () => {
    isHandledRef.current = true;
    setIsAnnounced(true);
  };

  const { contextSafe } = useGSAP(
    () => {
      const tape = tapeRef.current;
      if (!tape) return;

      const stopAt = (x: number) =>
        gsap.utils.clamp(
          0,
          MEASUREMENTS.length - 1,
          Math.round(-x / STOP_WIDTH),
        );

      const [draggable] = Draggable.create(tape, {
        type: 'x',
        inertia: true,
        dragClickables: true,
        // A raised tape would slide over the sticky header.
        zIndexBoost: false,
        edgeResistance: 0.85,
        bounds: { minX: -(MEASUREMENTS.length - 1) * STOP_WIDTH, maxX: 0 },
        snap: { x: (x: number) => -stopAt(x) * STOP_WIDTH },
        // Not onPress: a thumb that lands here to scroll the page is not a drag.
        onDragStart: takeOver,
        onDrag() {
          setActive(stopAt(this.x));
        },
        onThrowUpdate() {
          setActive(stopAt(this.x));
        },
        // Pressing kills the tween that was moving the tape, and only a throw restarts it.
        onRelease() {
          if (!this.isThrowing) pullTape({ tape, index: activeRef.current });
        },
      });
      // Draggable writes `pan-y` inline on the tape and everything in it, which blocks pinch zoom.
      [tape, ...tape.querySelectorAll<HTMLElement>('*')].forEach((element) => {
        element.style.touchAction = 'pan-y pinch-zoom';
      });

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.from('[data-tape="body"]', {
          xPercent: 60,
          duration: 1.4,
          ease: 'power4.out',
          scrollTrigger: { trigger: tape, start: 'top 88%' },
        });
        ScrollTrigger.create({
          trigger: tape,
          start: 'top 62%',
          end: 'top 4%',
          onUpdate: ({ progress }) => {
            // A held tape does not follow `active`, so the reading must wait too.
            if (isHandledRef.current || draggable.isPressed) return;
            const next = Math.min(
              MEASUREMENTS.length - 1,
              Math.floor(progress * MEASUREMENTS.length),
            );
            setActive(next);
          },
        });
      });

      return () => {
        draggable.kill();
        gsap.killTweensOf(tape);
      };
    },
    { scope: rootRef },
  );

  // Follows `active` from any source; a tape in the visitor's hand already moves by itself.
  useGSAP(
    () => {
      activeRef.current = active;
      const tape = tapeRef.current;
      if (!tape) return;
      const draggable = Draggable.get(tape);
      if (draggable?.isPressed || draggable?.isThrowing) return;

      pullTape({ tape, index: active });
      gsap.fromTo(
        '[data-tape="reading"]',
        { yPercent: 35, autoAlpha: 0 },
        {
          yPercent: 0,
          autoAlpha: 1,
          duration: window.matchMedia(MOTION_OK).matches ? 0.5 : 0,
          ease: 'power3.out',
          stagger: 0.05,
        },
      );
    },
    { scope: rootRef, dependencies: [active] },
  );

  const pick = contextSafe((index: number) => {
    takeOver();
    setActive(index);
    const tape = tapeRef.current;
    if (!tape) return;
    // A throw still running would carry the tape past the pick and overwrite it.
    Draggable.get(tape)?.tween?.kill();
    pullTape({ tape, index });
  });

  return (
    <section
      ref={rootRef}
      aria-labelledby="tape-title"
      // Clip, not hidden: focusing an off-screen reading would scroll a hidden box sideways.
      className="bg-landing-paper overflow-clip pt-20 pb-6 lg:pt-28 lg:pb-8"
    >
      <div
        className={`${LANDING_CONTAINER} grid gap-x-10 gap-y-6 lg:grid-cols-12 lg:items-end`}
      >
        <h2 id="tape-title" className={`${LANDING_HEADING} lg:col-span-7`}>
          It measures before it writes.
        </h2>
        <p
          className={`${LANDING_BODY} max-w-[30rem] lg:col-span-5 lg:col-start-8`}
        >
          Before any AI is involved, TailorCV measures each repository from its
          file tree. The resume is written from these readings, so what it says
          about a project comes from the project.
        </p>
      </div>

      <div className="relative mt-14 lg:mt-20">
        <div className={LANDING_CONTAINER}>
          <div data-tape="body">
            <div
              ref={tapeRef}
              className="bg-landing-tape text-landing-ink relative h-34 cursor-grab touch-pan-y rounded-l-md shadow-[0_14px_24px_-14px_rgb(11_45_35/0.45)] select-none active:cursor-grabbing"
              style={{
                width: TOTAL_INCHES * INCH,
                backgroundImage: [
                  `repeating-linear-gradient(90deg, var(--landing-ink) 0 2px, transparent 2px ${INCH}px)`,
                  `repeating-linear-gradient(90deg, var(--landing-ink) 0 1.5px, transparent 1.5px ${INCH / 2}px)`,
                  `repeating-linear-gradient(90deg, var(--landing-ink) 0 1px, transparent 1px ${INCH / 8}px)`,
                ].join(','),
                backgroundSize: '100% 34px, 100% 24px, 100% 13px',
                backgroundRepeat: 'no-repeat',
              }}
            >
              {/* The metal tip that hooks over the edge of what is being measured. */}
              <span
                aria-hidden="true"
                className="absolute inset-y-0 -left-3 w-5 rounded-l-md bg-linear-to-r from-[#8f9c97] via-[#e8eeeb] to-[#a7b3ae]"
              />
              <div aria-hidden="true" className="landing-display text-lg">
                {Array.from({ length: TOTAL_INCHES }, (_, inch) => (
                  <span
                    key={inch}
                    className="absolute top-8"
                    style={{ left: inch * INCH + 7 }}
                  >
                    {inch === 0 ? null : inch}
                  </span>
                ))}
              </div>
              {MEASUREMENTS.map(({ label }, index) => (
                <button
                  key={label}
                  type="button"
                  aria-pressed={index === active}
                  onClick={() => pick(index)}
                  // Tabbing to a reading that is off screen pulls the tape to it.
                  onFocus={(event) => {
                    if (event.currentTarget.matches(':focus-visible')) {
                      pick(index);
                    }
                  }}
                  className={`landing-display absolute bottom-0 flex h-17 items-center rounded-sm px-5 text-[2.125rem] leading-none transition-opacity ${index === active ? '' : 'opacity-45 hover:opacity-80'}`}
                  style={{ left: index * STOP_WIDTH }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* The fixed marker every reading is taken from. */}
          <span
            aria-hidden="true"
            className="bg-landing-thread-coral pointer-events-none absolute -top-4 -ml-px h-[calc(8.5rem+3.75rem)] w-0.5"
          >
            <span className="bg-landing-thread-coral absolute -top-1.5 -left-[7px] size-4 rounded-full" />
          </span>

          {/* Silent until the visitor takes over, so scrolling past announces nothing. */}
          <p aria-live="polite" className="sr-only">
            {isAnnounced ? `${reading.value}. ${reading.detail}` : null}
          </p>
          <div className="mt-11 grid min-h-52 gap-x-10 gap-y-5 pl-5 lg:grid-cols-12">
            <p
              data-tape="reading"
              className="landing-display text-landing-action text-[clamp(2.25rem,6.4vw,5.5rem)] leading-[0.95] text-balance lg:col-span-8"
            >
              {reading.value}
            </p>
            <div data-tape="reading" className="lg:col-span-4 lg:pt-3">
              <p className={LANDING_BODY}>{reading.detail}</p>
              {reading.paths ? (
                <ul className="font-landing-mono text-landing-ink mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  {reading.paths.map((path) => (
                    <li key={path}>{path}</li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
          <p className="text-landing-ink-muted mt-6 pl-5 text-sm">
            Readings from the sample repository. Drag the tape to go back.
          </p>
        </div>
      </div>
    </section>
  );
}
