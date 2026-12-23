'use client';

import Link from 'next/link';
import { useRef } from 'react';

import { ROUTES } from '@/lib/config/constants';

import { gsap, SplitText, useGSAP } from './gsap';
import { HeroPatternSheet } from './hero-pattern-sheet';
import {
  LANDING_BUTTON,
  LANDING_CONTAINER,
  LANDING_TEXT_LINK,
} from './landing-styles';

// Cleared after the entrance so the pattern sheet's hover dimming (opacity classes) is not overridden.
const ANIMATED_PROPS =
  'opacity,visibility,transform,strokeDasharray,strokeDashoffset';

// Clockwise from the scissors at the top-left corner, like cutting around a pattern piece.
const CUT_SEQUENCE = [
  { edge: 'top', axis: 'scaleX', duration: 0.3 },
  { edge: 'right', axis: 'scaleY', duration: 0.25 },
  { edge: 'bottom', axis: 'scaleX', duration: 0.3 },
  { edge: 'left', axis: 'scaleY', duration: 0.25 },
] as const;

/**
 * Renders the landing hero and plays its one-time entrance: headline lines,
 * then the repository tree, the cut line around the resume and the chalk links.
 * With reduced motion the final state shows straight away.
 */
export function Hero() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;

      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const q = gsap.utils.selector(root);
        const title = q('[data-hero="title"]');
        const treeRows = q('[data-hero="tree-row"]');
        const sheet = q('[data-hero="sheet"]');
        const sheetRows = q('[data-hero="sheet-row"]');
        const cutEdges = q('[data-cut]');
        const cutMarks = q('[data-hero="cut-mark"]');
        // The link layer is display:none on small screens, where path length can't be measured.
        const linkPaths = q('[data-hero="link-path"]').filter(
          (path) => path.getClientRects().length > 0,
        );

        SplitText.create(title, {
          type: 'lines',
          mask: 'lines',
          linesClass: 'landing-split-line',
          autoSplit: true,
          onSplit: (split) => {
            gsap.set(title, { autoAlpha: 1 });
            return gsap.fromTo(
              split.lines,
              { yPercent: 110 },
              {
                yPercent: 0,
                duration: 1,
                stagger: 0.12,
                ease: 'expo.out',
                onComplete: () => {
                  split.kill();
                  split.revert();
                },
              },
            );
          },
        });

        const timeline = gsap
          .timeline({
            defaults: { ease: 'power3.out' },
            onComplete: () => {
              gsap.set(
                [
                  ...treeRows,
                  ...sheet,
                  ...sheetRows,
                  ...cutEdges,
                  ...cutMarks,
                  ...linkPaths,
                ],
                { clearProps: ANIMATED_PROPS },
              );
            },
          })
          .fromTo(
            q('[data-hero="intro"]'),
            { autoAlpha: 0, y: 14 },
            { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.08 },
            0.35,
          )
          .fromTo(
            treeRows,
            { autoAlpha: 0, x: -8 },
            { autoAlpha: 1, x: 0, duration: 0.35, stagger: 0.04 },
            0.5,
          )
          .fromTo(sheet, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, 0.85);

        CUT_SEQUENCE.forEach(({ edge, axis, duration }, index) => {
          timeline.fromTo(
            q(`[data-cut="${edge}"]`),
            { [axis]: 0 },
            { [axis]: 1, duration, ease: 'none' },
            index === 0 ? 0.95 : '>',
          );
        });

        timeline
          .fromTo(
            cutMarks,
            { autoAlpha: 0 },
            { autoAlpha: 1, duration: 0.3, stagger: 0.12 },
            0.95,
          )
          .fromTo(
            sheetRows,
            { autoAlpha: 0, y: 8 },
            { autoAlpha: 1, y: 0, duration: 0.45, stagger: 0.05 },
            1.05,
          )
          .fromTo(
            linkPaths,
            { drawSVG: '0%' },
            {
              drawSVG: '100%',
              duration: 0.7,
              stagger: 0.15,
              ease: 'power2.inOut',
            },
            1.9,
          );

        // Children start hidden from their fromTo states above, so revealing the container cannot flash them.
        gsap.set(q('[data-hero="visual"]'), { autoAlpha: 1 });
      });

      return () => mm.revert();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      aria-labelledby="hero-title"
      className="landing-grid-paper overflow-hidden"
    >
      <div className={`${LANDING_CONTAINER} pt-16 pb-20 sm:pt-20 lg:pt-24 lg:pb-28`}>
        <h1
          id="hero-title"
          data-reveal
          data-hero="title"
          className="landing-display text-[clamp(2.5rem,7.2vw,5.5rem)] leading-[0.95] text-landing-ink"
        >
          <span className="block">Cut from your code.</span>
          <span className="block">Fitted to the job.</span>
        </h1>

        <div className="mt-10 grid gap-16 xl:mt-12 xl:grid-cols-12 xl:gap-10">
          <div className="xl:col-span-5">
            <p
              data-reveal
              data-hero="intro"
              className="max-w-136 text-[1.1875rem] leading-[1.55] text-landing-ink-muted"
            >
              TailorCV reads up to three of your GitHub repositories and writes
              a resume from what’s actually in them. Then it fits a new copy to
              each job you apply for.
            </p>
            <div
              data-reveal
              data-hero="intro"
              className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4"
            >
              <Link
                href={ROUTES.REGISTER}
                className={`${LANDING_BUTTON} inline-flex h-12 px-6 text-base`}
              >
                Create your resume
              </Link>
              <a href="#how-it-works" className={LANDING_TEXT_LINK}>
                How it works
              </a>
            </div>
            <p
              data-reveal
              data-hero="intro"
              className="mt-5 text-sm text-landing-ink-muted"
            >
              Free. Private repositories work too.
            </p>
          </div>

          <div className="xl:col-span-7">
            <HeroPatternSheet />
          </div>
        </div>
      </div>
    </section>
  );
}
