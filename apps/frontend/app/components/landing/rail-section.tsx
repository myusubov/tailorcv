'use client';

import { useRef } from 'react';

import { AssetSlot } from './asset-slot';
import { gsap, MOTION_OK, useGSAP } from './gsap';
import { InProgressTag } from './in-progress-tag';
import { WORKSPACE_PAGES } from './landing-content';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_HEADING,
} from './landing-styles';

/** How strongly a hanging page reacts to the rail moving, and how it settles. */
const SWING = { push: 0.0085, stiffness: 70, damping: 3.4, maxAngle: 13 };
const GLIDE_WINDOW_MS = 80;

/**
 * Renders the app's pages hanging from a clothes rail. The rail is a normal
 * horizontal scroller, so touch, trackpad and keyboard all work; a mouse can
 * also drag it, and the pages swing with the movement.
 */
export function RailSection() {
  const rootRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const rail = railRef.current;
      if (!rail) return;

      let drag: { x: number; left: number } | null = null;
      let glide = 0;
      let lastMoveAt = 0;
      const onDown = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse' || event.button !== 0) return;
        drag = { x: event.clientX, left: rail.scrollLeft };
        glide = 0;
        rail.setPointerCapture(event.pointerId);
      };
      const onUp = (event: PointerEvent) => {
        // Held still before letting go, so there is no speed left to carry on with.
        if (event.timeStamp - lastMoveAt > GLIDE_WINDOW_MS) glide = 0;
        drag = null;
      };
      const onMove = (event: PointerEvent) => {
        if (!drag) return;
        // A context menu can swallow the pointerup.
        if (event.buttons === 0) {
          onUp(event);
          return;
        }
        const before = rail.scrollLeft;
        rail.scrollLeft = drag.left - (event.clientX - drag.x);
        // Read back, because the rail stops at its ends however far the mouse goes.
        glide = rail.scrollLeft - before;
        lastMoveAt = event.timeStamp;
      };
      const listeners = new AbortController();
      const { signal } = listeners;
      rail.addEventListener('pointerdown', onDown, { signal });
      rail.addEventListener('pointermove', onMove, { signal });
      rail.addEventListener('pointerup', onUp, { signal });
      rail.addEventListener('pointercancel', onUp, { signal });

      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const pages = gsap.utils.toArray<HTMLElement>(
          '[data-rail="page"]',
          rail,
        );
        const swings = pages.map((_, index) => ({
          angle: 0,
          speed: 0,
          // Each page weighs a little differently, so they never swing in step.
          weight: 1 + index * 0.17,
          set: gsap.quickSetter(pages[index], 'rotation', 'deg'),
        }));
        let lastLeft = rail.scrollLeft;
        let isOnScreen = false;

        const swing = (_time: number, deltaMs: number) => {
          if (!isOnScreen) return;
          const delta = Math.min(0.032, deltaMs / 1000);
          if (!drag && Math.abs(glide) > 0.3) {
            rail.scrollLeft += glide;
            glide *= 0.94;
          }
          const velocity = (rail.scrollLeft - lastLeft) / delta;
          lastLeft = rail.scrollLeft;
          swings.forEach((page) => {
            const pull =
              velocity * SWING.push * 60 * delta -
              page.angle * SWING.stiffness * delta * page.weight;
            page.speed = (page.speed + pull) * Math.exp(-SWING.damping * delta);
            page.angle = gsap.utils.clamp(
              -SWING.maxAngle,
              SWING.maxAngle,
              page.angle + page.speed * delta,
            );
            page.set(page.angle);
          });
        };
        gsap.ticker.add(swing);

        const observer = new IntersectionObserver((entries) => {
          const isVisible = entries.at(-1)?.isIntersecting ?? false;
          // The first time the rail comes into view, everything is still settling.
          if (isVisible && !isOnScreen) {
            swings.forEach((page, index) => {
              page.speed += 38 + index * 9;
            });
          }
          isOnScreen = isVisible;
        });
        observer.observe(rail);

        return () => {
          gsap.ticker.remove(swing);
          observer.disconnect();
        };
      });

      return () => listeners.abort();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      aria-labelledby="rail-title"
      className="bg-landing-placeholder overflow-hidden pt-20 pb-12 lg:pt-28 lg:pb-16"
    >
      <div
        className={`${LANDING_CONTAINER} grid gap-x-10 gap-y-6 lg:grid-cols-12 lg:items-end`}
      >
        <h2 id="rail-title" className={`${LANDING_HEADING} lg:col-span-7`}>
          Every version on one rail.
        </h2>
        <div className="lg:col-span-5 lg:col-start-8">
          <p className={`${LANDING_BODY} max-w-[30rem]`}>
            Your first resume is a starting point. Edit it, make a tailored copy
            for each job, and keep them all together.
          </p>
          <p className="text-landing-ink-muted mt-4">
            <InProgressTag />
          </p>
        </div>
      </div>

      <div className="relative mt-14 lg:mt-20">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-4 bg-linear-to-b from-[#f7faf8] via-[#aab8b1] to-[#66766e] shadow-[0_10px_14px_-6px_rgb(11_45_35/0.35)]"
        />
        <div
          ref={railRef}
          role="region"
          aria-label="Pages in TailorCV"
          tabIndex={0}
          className="cursor-grab overflow-x-auto overflow-y-hidden pb-14 select-none [scrollbar-width:none] active:cursor-grabbing"
        >
          <ul className="flex w-max gap-12 px-[max(1.25rem,calc((100vw-76rem)/2))] sm:gap-16">
            {WORKSPACE_PAGES.map((page) => (
              <li
                key={page.title}
                data-rail="page"
                className="origin-[50%_0.5rem]"
              >
                <Hanger />
                <div
                  className={`bg-landing-sheet -mt-px rounded-2xl p-3 pb-7 shadow-[0_30px_40px_-24px_rgb(11_45_35/0.4)] ${page.isWide ? 'w-[min(84vw,43rem)]' : 'w-[min(80vw,29rem)]'}`}
                >
                  <AssetSlot
                    assetId={page.assetId}
                    sizes={page.isWide ? '43rem' : '29rem'}
                  />
                  <h3 className="landing-display mt-6 px-4 text-[1.75rem] leading-none">
                    {page.title}
                  </h3>
                  <p className="text-landing-ink-muted mt-2.5 max-w-[34rem] px-4 text-[1.0625rem] leading-normal">
                    {page.body}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** A wire hanger whose hook goes over the rail. */
function Hanger() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 118"
      className="mx-auto block w-72"
      fill="none"
      stroke="#51635b"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M146 20C142 6 152 2 160 2C172 2 178 12 174 22C171 31 160 33 160 46V54" />
      <path d="M160 54L22 116H298L160 54Z" />
    </svg>
  );
}
