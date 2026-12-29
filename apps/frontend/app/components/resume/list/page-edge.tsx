import { useId } from 'react';

import type { ResumeListItem } from '@/lib/types/resumes';

import styles from './resume-card.module.css';

const EDGE_PATH =
  'M14 8H156A6 6 0 0 1 162 14V206A6 6 0 0 1 156 212H14A6 6 0 0 1 8 206V14A6 6 0 0 1 14 8';

type PageEdgeProps = {
  status: ResumeListItem['status'];
};

/**
 * Draws the page's stitched edge: torn when failed, none while generating, and
 * sewn when ready only while the card's link is hovered or focused.
 */
export function PageEdge({ status }: PageEdgeProps) {
  const maskId = useId();

  return (
    <svg viewBox="0 0 170 220" className={styles.edge}>
      {status === 'READY' && (
        <>
          {/* The mask is a solid line, so drawing it shows the stitches one by one. */}
          <mask
            id={maskId}
            maskUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="170"
            height="220"
          >
            <path
              d={EDGE_PATH}
              pathLength={1}
              stroke="#fff"
              strokeWidth="6"
              className={styles.edgeReveal}
            />
          </mask>
          <path
            d={EDGE_PATH}
            mask={`url(#${maskId})`}
            className={styles.stitches}
          />
        </>
      )}

      {status === 'FAILED' && (
        <>
          <path
            d="M14 8H156A6 6 0 0 1 162 14V128"
            className={styles.stitches}
          />
          <path d="M14 8A6 6 0 0 0 8 14V92" className={styles.stitches} />
          <path
            d="M162 130c1 10-9 9-12 17s7 13 1 21-13 2-11 10"
            className={styles.looseThread}
          />
        </>
      )}
    </svg>
  );
}
