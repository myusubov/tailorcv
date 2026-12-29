import styles from './delete-resume-art.module.css';

const TEXT_LINES = [
  { y: 26, width: 24 },
  { y: 33, width: 18 },
  { y: 40, width: 22 },
  { y: 47, width: 14 },
];

/** Draws a resume page dropping into a trash can, as a looping decoration. */
export function DeleteResumeArt() {
  return (
    <svg viewBox="0 0 240 156" aria-hidden="true" className={styles.art}>
      <ellipse cx="120" cy="146" rx="46" ry="4" className={styles.shadow} />

      <g className={styles.bin}>
        <ellipse cx="120" cy="82" rx="38" ry="6" className={styles.mouth} />

        {/* The page sits between the opening and the front, so it goes in. */}
        <g className={styles.page}>
          <rect
            x="100"
            y="6"
            width="40"
            height="52"
            rx="3"
            className={styles.paper}
          />
          <rect
            x="104"
            y="10"
            width="32"
            height="44"
            rx="2"
            className={styles.stitches}
          />
          <rect
            x="108"
            y="16"
            width="20"
            height="4"
            rx="2"
            className={styles.headline}
          />
          {TEXT_LINES.map(({ y, width }) => (
            <rect
              key={y}
              x="108"
              y={y}
              width={width}
              height="3"
              rx="1.5"
              className={styles.line}
            />
          ))}
          <path d="M140 16c8-3 12 3 9 9" className={styles.thread} />
        </g>

        <path
          d="M82 82C82 85.3 99 88 120 88S158 85.3 158 82L151.4 137Q150.5 144 143.5 144H96.5Q89.5 144 88.6 137Z"
          className={styles.can}
        />
        <path
          d="M82 82C82 85.3 99 88 120 88S158 85.3 158 82"
          className={styles.rim}
        />
        <path d="M104 108V132M120 110V134M136 108V132" className={styles.rib} />
        <path d="M86.5 97Q120 104 153.5 97" className={styles.thread} />

        <g className={styles.lid}>
          <path
            d="M108 73V68Q108 62 114 62H126Q132 62 132 68V73"
            className={styles.can}
          />
          <path
            d="M80 84Q80 72 120 72T160 84Q160 89 154 89H86Q80 89 80 84Z"
            className={styles.can}
          />
          <path d="M88 83Q120 86 152 83" className={styles.thread} />
        </g>
      </g>

      <path
        d="M74 66L63 58M166 66L177 58M95 52L90 41M145 52L150 41"
        className={styles.bits}
      />
    </svg>
  );
}
