'use client';

import { useRef } from 'react';
import Image from 'next/image';
import { useGSAP } from '@gsap/react';
import { Icon } from '@iconify/react';
import gsap from 'gsap';

import { AuthArtwork } from '@/app/components/auth/auth-artwork';
import { LOGOS } from '@/lib/config/constants';
import { RESUME_LINE_COLORS } from '@/lib/constants/github';

// Not imported from landing/gsap.ts, which would add its scroll and drag plugins to this page.
gsap.registerPlugin(useGSAP);

const MOTION_OK = '(prefers-reduced-motion: no-preference)';

/** Seconds to wait for the card's own entrance to finish. */
const START_DELAY = 0.6;
const SECONDS_BETWEEN_DOTS = 0.62;

const TEXT_MASK =
  'linear-gradient(90deg, #000 var(--reveal), transparent calc(var(--reveal) + 30%))';

const SAMPLE_LINES = [
  {
    file: 'README.md',
    line: 'Full-Stack TypeScript Engineer',
    color: RESUME_LINE_COLORS[0],
  },
  {
    file: 'accounts.controller.ts',
    line: 'Built a layered Express API for accounts and transactions.',
    color: RESUME_LINE_COLORS[1],
  },
  {
    file: 'schema.prisma',
    line: 'Modelled the data in PostgreSQL with Prisma.',
    color: RESUME_LINE_COLORS[2],
  },
];

/**
 * Renders a sample repository turning into resume lines, over the auth artwork.
 * On mount, each file's dot drops through the badge once and draws the line it leads to.
 * Shows the finished card from the start when reduced motion is on.
 */
export function GitHubResumePreview() {
  const sheetsRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const sheets = sheetsRef.current;
        if (!sheets) return;

        const find = (part: string) =>
          gsap.utils.toArray<HTMLElement>(`[data-part="${part}"]`, sheets);
        const dots = find('dot');
        const travelers = find('traveler');
        const bars = find('bar');
        const texts = find('text');
        const [badge] = find('badge');
        const [arrow] = find('arrow');

        const centerX = (element: HTMLElement) => {
          const { left, width } = element.getBoundingClientRect();
          return left + width / 2 - sheets.getBoundingClientRect().left;
        };
        const topOf = (element: HTMLElement) =>
          element.getBoundingClientRect().top -
          sheets.getBoundingClientRect().top;
        const centerY = (element: HTMLElement) =>
          topOf(element) + element.getBoundingClientRect().height / 2;

        gsap.set(travelers, { xPercent: -50, yPercent: -50 });
        gsap.set(bars, { scaleY: 0, transformOrigin: '50% 0%' });
        gsap.set(texts, { '--reveal': '-30%', maskImage: TEXT_MASK, x: -6 });

        const timeline = gsap.timeline({ delay: START_DELAY });

        SAMPLE_LINES.forEach(({ color }, index) => {
          const dot = dots[index];
          const traveler = travelers[index];
          const bar = bars[index];
          const text = texts[index];

          // Positions are functions so each is measured when its step starts, after any late layout shift.
          const drop = gsap
            .timeline()
            .set(traveler, {
              x: () => centerX(dot),
              y: () => centerY(dot),
              autoAlpha: 1,
            })
            .set(dot, { scale: 0 }, '<')

            .addLabel('fall')
            .to(
              traveler,
              { x: () => centerX(badge), duration: 0.5, ease: 'sine.out' },
              'fall',
            )
            .to(
              traveler,
              { y: () => centerY(badge), duration: 0.5, ease: 'power2.in' },
              'fall',
            )
            .to(
              badge,
              {
                scale: 1.07,
                borderColor: color,
                duration: 0.15,
                ease: 'power2.out',
                yoyo: true,
                repeat: 1,
              },
              'fall+=0.44',
            )
            .to(
              arrow,
              {
                y: 3,
                duration: 0.15,
                ease: 'power2.out',
                yoyo: true,
                repeat: 1,
              },
              '<',
            )

            // Sideways first, then down the margin, so the dot doesn't cross the resume lines.
            .addLabel('sweep', 'fall+=0.54')
            .to(
              traveler,
              { x: () => centerX(bar), duration: 0.48, ease: 'power3.out' },
              'sweep',
            )
            .to(
              traveler,
              { y: () => topOf(bar), duration: 0.48, ease: 'power2.in' },
              'sweep',
            )

            .addLabel('draw')
            .to(
              traveler,
              {
                y: () => topOf(bar) + bar.offsetHeight,
                scale: 0.3,
                duration: 0.32,
                ease: 'power2.out',
              },
              'draw',
            )
            .to(bar, { scaleY: 1, duration: 0.32, ease: 'power2.out' }, 'draw')
            .set(traveler, { autoAlpha: 0 })
            .to(
              text,
              {
                '--reveal': '100%',
                x: 0,
                duration: 0.7,
                ease: 'power2.out',
                clearProps: 'maskImage,transform,--reveal',
              },
              'draw+=0.06',
            )
            .to(
              dot,
              { scale: 1, duration: 0.45, ease: 'back.out(2.5)' },
              'draw+=0.1',
            );

          timeline.add(drop, index * SECONDS_BETWEEN_DOTS);
        });
      });
    },
    { scope: sheetsRef },
  );

  return (
    <div
      role="img"
      aria-label="Example: three files from a repository become three lines on a resume"
      className="relative flex flex-col items-center justify-center overflow-hidden px-5 py-7 md:flex-1 md:p-8"
    >
      <AuthArtwork sizes="(min-width: 768px) 460px, 100vw" />

      {/* The sheets use the light-only landing colors, so they stay paper in dark mode. */}
      <div
        ref={sheetsRef}
        className="text-landing-ink relative flex w-full max-w-84 flex-col text-[0.8125rem] leading-snug"
      >
        <div className="bg-landing-sheet w-[78%] self-start rounded-xl p-4 pb-7 shadow-xl">
          <p className="flex items-center gap-2 font-semibold">
            <Icon icon="mdi:github" className="size-4.5" />
            ledger-app
          </p>
          <ul className="mt-3 flex flex-col gap-2">
            {SAMPLE_LINES.map(({ file, color }) => (
              <li key={file} className="flex items-center gap-2.5">
                <span
                  data-part="dot"
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                {file}
              </li>
            ))}
          </ul>
        </div>

        <div
          data-part="badge"
          className="bg-landing-sheet border-landing-rule relative z-10 -my-3.5 flex items-center gap-2.5 self-center rounded-full border px-3.5 py-2 shadow-lg"
        >
          <Icon icon="mdi:github" className="size-5" />
          <span data-part="arrow" className="text-landing-ink-muted size-4">
            <Icon icon="lucide:arrow-down" className="size-4" />
          </span>
          <Image
            src={LOGOS.TAILORCV_PRIMARY}
            alt=""
            width={20}
            height={20}
            unoptimized
          />
        </div>

        <div className="bg-landing-sheet w-[88%] self-end rounded-xl p-4 pt-7 shadow-xl">
          <p className="auth-display text-xl leading-none">Sam Rivera</p>
          <ul className="mt-3 flex flex-col gap-2.5">
            {SAMPLE_LINES.map(({ line, color }) => (
              <li key={line} className="flex gap-2.5">
                <span
                  data-part="bar"
                  className="w-0.75 shrink-0 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span data-part="text">{line}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Below the badge's z-10, so each dot passes behind it. */}
        {SAMPLE_LINES.map(({ file, color }) => (
          <span
            key={file}
            data-part="traveler"
            className="invisible absolute top-0 left-0 z-5 size-2 rounded-full"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  );
}
