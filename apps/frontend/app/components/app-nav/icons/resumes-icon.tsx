import styles from './icons.module.css';

/** Draws a resume whose lines write themselves when its link is hovered or becomes current. */
export function ResumesIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={styles.icon}>
      <path d="M9 3.5h10.5L26 10v16a2.5 2.5 0 0 1-2.5 2.5H9A2.5 2.5 0 0 1 6.5 26V6A2.5 2.5 0 0 1 9 3.5z" />
      <g className={styles.accent}>
        <path
          className={`${styles.line} ${styles.first}`}
          pathLength={1}
          d="M11.5 13.5h9"
        />
        <path
          className={`${styles.line} ${styles.second}`}
          pathLength={1}
          d="M11.5 18.3h9"
        />
        <path
          className={`${styles.line} ${styles.third}`}
          pathLength={1}
          d="M11.5 23h5"
        />
      </g>
    </svg>
  );
}
