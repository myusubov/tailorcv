const OUTLINE =
  'M79.63 92.81C74.02 96.69 66.13 96.53 59.58 94.36C53.04 92.2 48.05 88.99 43.07 88.09C38.08 87.18 32.29 88.43 25.4 88.15C18.52 87.86 11.07 85.23 7.19 79.63C3.31 74.02 3.47 66.13 5.64 59.58C7.8 53.04 11.01 48.05 11.91 43.07C12.82 38.08 11.57 32.29 11.85 25.4C12.14 18.52 14.77 11.07 20.37 7.19C25.98 3.31 33.87 3.47 40.42 5.64C46.96 7.8 51.95 11.01 56.93 11.91C61.92 12.82 67.71 11.57 74.6 11.85C81.48 12.14 88.93 14.77 92.81 20.37C96.69 25.98 96.53 33.87 94.36 40.42C92.2 46.96 88.99 51.95 88.09 56.93C87.18 61.92 88.43 67.71 88.15 74.6C87.86 81.48 85.23 88.93 79.63 92.81Z';
const HOLE =
  'M77.36 39.32A15.35 15.35 0 1 0 46.66 39.32A15.35 15.35 0 1 0 77.36 39.32Z';

/** Loops the logo mark drawing itself. Hidden from screen readers, so state the wait in text. */
export function DrawingLogo({ className }: { className: string }) {
  return (
    // Must match public/brand/tailorcv-mark-primary.svg.
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      className={`text-accent shrink-0 ${className}`}
    >
      <path
        className="logo-loader-fill"
        d={`${OUTLINE}${HOLE}`}
        fill="currentColor"
        fillRule="evenodd"
      />
      {/* pathLength makes both lines 1 long, so one dash animation draws them in step. */}
      <g
        className="logo-loader-lines"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
      >
        <path d={OUTLINE} pathLength={1} />
        <path d={HOLE} pathLength={1} />
      </g>
    </svg>
  );
}
