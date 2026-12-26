import styles from './icons.module.css';

/** Draws a Git branch that grows when its link is hovered or becomes current. */
export function ProjectsIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={styles.icon}>
      <path
        className={`${styles.line} ${styles.first}`}
        pathLength={1}
        d="M9.5 21.8V10.2"
      />
      <path
        className={`${styles.line} ${styles.second}`}
        pathLength={1}
        d="M9.5 21.5c0-6.5 13-3 13-10.3"
      />
      <circle
        className={`${styles.dot} ${styles.first}`}
        cx="9.5"
        cy="25"
        r="3.2"
      />
      <circle
        className={`${styles.dot} ${styles.second}`}
        cx="9.5"
        cy="7"
        r="3.2"
      />
      <circle
        className={`${styles.dot} ${styles.third} ${styles.accent}`}
        cx="22.5"
        cy="8"
        r="3.2"
      />
    </svg>
  );
}
