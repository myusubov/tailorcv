import type { CSSProperties } from 'react';

import styles from './icons.module.css';

const KNOBS = [
  { x: 21, y: 8, slide: '-10px' },
  { x: 11, y: 16, slide: '10px' },
  { x: 19, y: 24, slide: '-8px' },
];

/** Draws three sliders whose knobs move when its link is hovered or becomes current. */
export function SettingsIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={styles.icon}>
      <path d="M4.5 8h23M4.5 16h23M4.5 24h23" />
      {KNOBS.map(({ x, y, slide }) => (
        <circle
          key={y}
          className={styles.knob}
          style={{ '--slide': slide } as CSSProperties}
          cx={x}
          cy={y}
          r="4"
        />
      ))}
    </svg>
  );
}
