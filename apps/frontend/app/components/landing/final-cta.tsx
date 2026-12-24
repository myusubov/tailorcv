'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { LOGOS, ROUTES } from '@/lib/config/constants';

import { MOTION_OK } from './gsap';
import {
  LANDING_BUTTON_INK,
  LANDING_CONTAINER,
  LANDING_TEXT_LINK,
} from './landing-styles';
import type { JacketScene } from './three/jacket-scene';

/** Renders the closing call to action beside the logo as a sewn jacket that can be spun. */
export function FinalCta() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isFlat, setIsFlat] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let scene: JacketScene | null = null;
    let isCancelled = false;

    // Loads a screen early; the halves come together once most of the jacket is visible.
    const loader = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1)?.isIntersecting) return;
        loader.disconnect();
        void import('./three/jacket-scene')
          .then(({ createJacketScene }) => {
            if (isCancelled) return;
            scene = createJacketScene({
              canvas,
              isStill: !window.matchMedia(MOTION_OK).matches,
            });
            if (scene) joiner.observe(canvas);
            else setIsFlat(true);
          })
          .catch(() => setIsFlat(true));
      },
      { rootMargin: '100% 0px' },
    );
    const joiner = new IntersectionObserver(
      (entries) => {
        if (!entries.at(-1)?.isIntersecting) return;
        joiner.disconnect();
        scene?.join();
      },
      { threshold: 0.55 },
    );
    loader.observe(canvas);

    return () => {
      isCancelled = true;
      loader.disconnect();
      joiner.disconnect();
      scene?.dispose();
    };
  }, []);

  return (
    <section
      aria-labelledby="cta-title"
      className="bg-landing-tape text-landing-ink overflow-hidden"
    >
      <div
        className={`${LANDING_CONTAINER} grid lg:min-h-[46rem] lg:grid-cols-12 lg:items-center`}
      >
        <div className="relative z-10 pt-24 lg:col-span-6 lg:py-32">
          <h2
            id="cta-title"
            className="landing-display text-[clamp(3rem,7.4vw,6.5rem)] leading-[0.88] text-balance"
          >
            Your repositories are the first draft.
          </h2>
          <p className="mt-7 max-w-[28rem] text-[1.1875rem] leading-[1.45]">
            Connect GitHub, pick up to three repositories and get your first
            resume. It’s free, with no plans to choose from.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
            <Link
              href={ROUTES.REGISTER}
              className={`${LANDING_BUTTON_INK} inline-flex h-13 px-7 text-[1.0625rem]`}
            >
              Create your resume
            </Link>
            <Link href={ROUTES.LOGIN} className={LANDING_TEXT_LINK}>
              Sign in
            </Link>
          </div>
        </div>

        <div className="relative h-[26rem] sm:h-[34rem] lg:col-span-6 lg:h-full lg:min-h-[46rem]">
          {isFlat ? (
            <Image
              src={LOGOS.TAILORCV_PRIMARY}
              alt=""
              fill
              unoptimized
              className="object-contain p-16"
            />
          ) : (
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="absolute -inset-x-8 inset-y-0 h-full w-[calc(100%+4rem)] cursor-grab touch-pan-y touch-pinch-zoom mask-x-from-88% mask-x-to-100% active:cursor-grabbing lg:-inset-x-24 lg:w-[calc(100%+12rem)]"
            />
          )}
        </div>
      </div>
    </section>
  );
}
