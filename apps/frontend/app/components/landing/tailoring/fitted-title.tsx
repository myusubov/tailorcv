'use client';

import { useFittedWidth } from './use-fitted-width';

/** Sets a job title to exactly the column's width by adjusting the letters, not the size. */
export function FittedTitle({ children }: { children: string }) {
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
