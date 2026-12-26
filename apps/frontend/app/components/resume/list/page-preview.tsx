import type { CSSProperties } from 'react';
import { cn } from '@heroui/react';

import type { ResumeListItem } from '@/lib/types/resumes';

import { PageEdge } from './page-edge';
import styles from './resume-card.module.css';

const FULL_LINES = [
  { width: 96 },
  { width: 88 },
  { width: 60 },
  { width: 30, isHeading: true },
  { width: 94 },
  { width: 78 },
  { width: 36, isHeading: true },
  { width: 90 },
  { width: 97 },
  { width: 70 },
];

const FAILED_LINES = [{ width: 92 }, { width: 54 }];

type PagePreviewProps = Pick<ResumeListItem, 'headline' | 'status'>;

/** Draws a small resume page. Only the headline is real, because no template is chosen yet. */
export function PagePreview({ headline, status }: PagePreviewProps) {
  const lines: { width: number; isHeading?: boolean }[] =
    status === 'FAILED' ? FAILED_LINES : FULL_LINES;

  return (
    <span aria-hidden="true" className={styles.page}>
      <span
        className={cn(
          styles.content,
          status === 'GENERATING' && styles.writing,
        )}
      >
        {headline ? (
          <span className={cn('font-landing', styles.headline)}>
            {headline}
          </span>
        ) : (
          <span
            className={cn(styles.line, styles.missingHeadline)}
            style={{ '--order': 0, width: '68%' } as CSSProperties}
          />
        )}
        {lines.map(({ width, isHeading }, index) => (
          <span
            key={width}
            className={cn(styles.line, isHeading && styles.heading)}
            style={
              { '--order': index + 1, width: `${width}%` } as CSSProperties
            }
          />
        ))}
      </span>
      <PageEdge status={status} />
    </span>
  );
}
