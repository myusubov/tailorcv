'use client';

import { useRef } from 'react';

import { gsap, MOTION_OK, useGSAP } from './gsap';
import { RULES } from './landing-content';
import {
  LANDING_BODY,
  LANDING_CONTAINER,
  LANDING_HEADING,
  LANDING_SECTION,
} from './landing-styles';

const TEETH = 9;
const TOOTH_DEPTH = 7;

/** One half of a strip cut with pinking shears, as a CSS clip path. */
function getCutClip({ cut, side }: { cut: number; side: 'left' | 'right' }) {
  const edge = Array.from({ length: TEETH + 1 }, (_, index) => {
    const offset = index % 2 === 0 ? -TOOTH_DEPTH : TOOTH_DEPTH;
    return `calc(${cut}% + ${offset}px) ${(index / TEETH) * 100}%`;
  });
  const outer =
    side === 'left' ? ['0% 100%', '0% 0%'] : ['100% 100%', '100% 0%'];
  return `polygon(${[...edge, ...outer].join(', ')})`;
}

/** Renders the writing rules, each with an example claim that gets cut in two as it scrolls in. */
export function RulesSection() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        gsap.utils.toArray<HTMLElement>('[data-rule]').forEach((rule) => {
          const q = gsap.utils.selector(rule);
          gsap
            .timeline({
              scrollTrigger: { trigger: rule, start: 'top 68%' },
            })
            .fromTo(
              q('[data-half="left"]'),
              { x: 0, y: 0, rotate: 0 },
              {
                x: -8,
                y: 5,
                rotate: -2.4,
                duration: 0.9,
                ease: 'elastic.out(1, 0.55)',
              },
              0.1,
            )
            .fromTo(
              q('[data-half="right"]'),
              { x: 0, y: 0, rotate: 0 },
              {
                x: 16,
                y: 13,
                rotate: 3.4,
                duration: 1.1,
                ease: 'elastic.out(1, 0.5)',
              },
              0.1,
            );
        });
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      aria-labelledby="rules-title"
      className={`${LANDING_SECTION} bg-landing-paper overflow-hidden`}
    >
      <div className={LANDING_CONTAINER}>
        <div className="grid gap-x-10 gap-y-6 lg:grid-cols-12 lg:items-end">
          <h2 id="rules-title" className={`${LANDING_HEADING} lg:col-span-7`}>
            What ends up on the cutting room floor.
          </h2>
          <p
            className={`${LANDING_BODY} max-w-[30rem] lg:col-span-5 lg:col-start-8`}
          >
            The AI writes your headline, summary, skills and projects under
            these rules. You can edit every word, so read it before you send it.
          </p>
        </div>

        <ul className="mt-16 space-y-14 lg:mt-24 lg:space-y-16">
          {RULES.map((rule) => (
            <li
              key={rule.title}
              data-rule
              className="grid gap-x-10 gap-y-9 lg:grid-cols-12 lg:items-center"
            >
              <p className="group relative lg:col-span-7">
                <span className="sr-only">Never written: </span>
                {(['left', 'right'] as const).map((side) => (
                  <span
                    key={side}
                    data-half={side}
                    aria-hidden={side === 'right'}
                    className={`block ${side === 'right' ? 'absolute inset-0 origin-bottom-left translate-x-4 translate-y-3 rotate-[3.4deg]' : 'origin-bottom-right -translate-x-2 translate-y-1 -rotate-[2.4deg]'}`}
                  >
                    <span
                      className={`landing-display text-landing-ink flex min-h-26 items-center px-6 py-5 text-[clamp(1.5rem,3.1vw,2.5rem)] leading-[1.02] transition-transform duration-500 ease-out sm:px-9 lg:min-h-32 ${side === 'right' ? 'group-hover:translate-x-5 group-hover:translate-y-2 group-hover:rotate-2' : 'group-hover:-translate-x-2'}`}
                      style={{
                        backgroundColor: rule.color,
                        clipPath: getCutClip({ cut: rule.cut, side }),
                      }}
                    >
                      {rule.example}
                    </span>
                  </span>
                ))}
              </p>
              <div className="lg:col-span-4 lg:col-start-9">
                <h3 className="landing-display text-[1.625rem] leading-[1.05]">
                  {rule.title}
                </h3>
                <p className={`${LANDING_BODY} mt-2.5`}>{rule.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
