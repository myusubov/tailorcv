'use client';

import { useRef } from 'react';

import { AssetSlot } from './asset-slot';
import { gsap, ScrollTrigger, useGSAP } from './gsap';
import { InProgressTag } from './in-progress-tag';
import { STEPS } from './landing-content';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_HEADING,
  LANDING_SECTION,
} from './landing-styles';

const SEWN_QUERY =
  '(min-width: 1024px) and (prefers-reduced-motion: no-preference)';

/** Centre of an element relative to `root`, ignoring transforms that are still animating. */
function getCentre({
  element,
  root,
}: {
  element: HTMLElement;
  root: HTMLElement;
}) {
  let x = element.offsetWidth / 2;
  let y = element.offsetHeight / 2;
  let node: HTMLElement | null = element;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y };
}

/** A route that starts above the first screenshot, passes behind each one and leaves below the last. */
function getSeamPath({
  root,
  slots,
}: {
  root: HTMLElement;
  slots: HTMLElement[];
}) {
  const centres = slots.map((slot) => getCentre({ element: slot, root }));
  const [first] = centres;
  const last = centres[centres.length - 1];
  const points = [
    {
      x: root.offsetWidth * 0.86,
      y: first.y - slots[0].offsetHeight / 2 - 190,
    },
    ...centres,
    { x: root.offsetWidth * 0.62, y: root.offsetHeight + 20 },
  ];

  return points.slice(1).reduce((path, point, index) => {
    const from = points[index];
    const isLast = point.y > last.y;
    const middle = from.y + (point.y - from.y) * (isLast ? 0.6 : 0.5);
    return `${path} C ${from.x} ${middle} ${point.x} ${middle} ${point.x} ${point.y}`;
  }, `M ${points[0].x} ${points[0].y}`);
}

/** Renders the three steps from repository to PDF, sewn together by a needle that follows the scroll. */
export function StepsSection() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      if (!root) return;
      const q = gsap.utils.selector(root);
      const slots = q('[data-step="slot"]') as HTMLElement[];
      const seam = q('[data-seam="stitches"]')[0] as unknown as SVGPathElement;
      const reveal = q('[data-seam="reveal"]')[0] as unknown as SVGPathElement;
      const needle = q('[data-seam="needle"]')[0];

      const mm = gsap.matchMedia();
      mm.add(SEWN_QUERY, () => {
        let sewing: gsap.core.Timeline | null = null;
        let measuredSize = '';

        // GSAP turns SVG elements around their box's corner by default, which
        // would swing the eye off the end of the stitches.
        gsap.set(needle, { svgOrigin: '0 0' });

        const measure = () => {
          const size = `${root.offsetWidth}x${root.offsetHeight}`;
          if (size === measuredSize) return;
          measuredSize = size;
          sewing?.scrollTrigger?.kill();
          sewing?.kill();
          // The old timeline can leave the needle showing, and the new one would
          // take that as its starting state.
          gsap.set(needle, { autoAlpha: 0 });

          const path = getSeamPath({ root, slots });
          seam.setAttribute('d', path);
          reveal.setAttribute('d', path);
          sewing = gsap
            .timeline({
              defaults: { ease: 'none', duration: 1 },
              scrollTrigger: {
                trigger: root,
                start: 'top 45%',
                end: 'bottom 75%',
                scrub: 0.7,
              },
            })
            .fromTo(reveal, { drawSVG: '0%' }, { drawSVG: '100%' }, 0)
            .to(needle, { motionPath: { path, autoRotate: true } }, 0)
            // Parked out of sight until the sewing starts.
            .set(needle, { autoAlpha: 1 }, 0.004);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(root);

        slots.forEach((slot) => {
          gsap.from(slot, {
            y: 90,
            rotate: slot.dataset.side === 'left' ? -5 : 5,
            ease: 'none',
            scrollTrigger: {
              trigger: slot,
              start: 'top bottom',
              end: 'top 45%',
              scrub: 0.5,
            },
          });
        });

        return () => {
          observer.disconnect();
          sewing?.scrollTrigger?.kill();
          sewing?.kill();
        };
      });
      ScrollTrigger.refresh();

      // Late fonts and opening panels move every section below them, on the whole
      // page. The safe refresh is debounced and waits until scrolling stops.
      const pageObserver = new ResizeObserver(() => {
        ScrollTrigger.refresh(true);
      });
      pageObserver.observe(document.body);
      return () => pageObserver.disconnect();
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      id="how-it-works"
      aria-labelledby="steps-title"
      className={`${LANDING_SECTION} bg-landing-paper relative scroll-mt-16 overflow-hidden`}
    >
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden size-full motion-safe:lg:block"
      >
        <defs>
          <mask
            id="seam-mask"
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="100%"
            height="100%"
          >
            <path
              data-seam="reveal"
              fill="none"
              stroke="#fff"
              strokeWidth={16}
            />
          </mask>
        </defs>
        <path
          data-seam="stitches"
          mask="url(#seam-mask)"
          fill="none"
          stroke="var(--landing-thread-coral)"
          strokeWidth={5}
          strokeLinecap="round"
          strokeDasharray="20 15"
        />
        <g data-seam="needle" style={{ visibility: 'hidden' }}>
          <path
            d="M-10 0C-10-5-4-6 8-6 44-5 80-2 112 0 80 2 44 5 8 6-4 6-10 5-10 0Z"
            fill="#c3cfca"
          />
          <path d="M-10 0C-10-5-4-6 8-6 44-5 80-2 112 0Z" fill="#eef3f0" />
          <path
            d="M-3 0H14"
            stroke="var(--landing-ink)"
            strokeWidth={3.5}
            strokeLinecap="round"
          />
        </g>
      </svg>

      <div className={`${LANDING_CONTAINER} relative`}>
        <h2 id="steps-title" className={`${LANDING_HEADING} max-w-[11ch]`}>
          From repository to resume.
        </h2>

        <ol className="mt-14 space-y-20 lg:mt-24 lg:space-y-40">
          {STEPS.map((step, index) => {
            const isFlipped = index % 2 === 1;
            return (
              <li
                key={step.title}
                className="grid gap-x-10 gap-y-8 lg:grid-cols-12 lg:items-center"
              >
                <div
                  data-step="slot"
                  data-side={isFlipped ? 'right' : 'left'}
                  className={
                    isFlipped
                      ? 'lg:order-2 lg:col-span-7 lg:col-start-6'
                      : 'lg:col-span-7'
                  }
                >
                  <AssetSlot
                    assetId={step.assetId}
                    sizes="(min-width: 1024px) 44rem, 100vw"
                  />
                </div>
                <div
                  className={
                    isFlipped
                      ? 'lg:order-1 lg:col-span-4 lg:col-start-1 lg:row-start-1'
                      : 'lg:col-span-4 lg:col-start-9'
                  }
                >
                  <h3 className="landing-display text-[clamp(1.75rem,2.7vw,2.375rem)] leading-[1.02] text-balance">
                    {step.title}
                  </h3>
                  <p className={`${LANDING_BODY} mt-4`}>{step.body}</p>
                  {step.inProgress ? (
                    <p className="text-landing-ink-muted mt-5">
                      <InProgressTag />
                    </p>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
