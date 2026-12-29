import Link from 'next/link';
import { cn } from '@heroui/react';

import { RelativeTime } from '@/app/components/ui/relative-time';
import { ROUTES } from '@/lib/config/constants';
import type { ResumeListItem } from '@/lib/types/resumes';

import { PagePreview } from './page-preview';
import { ResumeCardMenu } from './resume-card-menu';
import styles from './resume-card.module.css';

const STATUS_LABELS: Record<ResumeListItem['status'], string> = {
  GENERATING: 'Generating',
  READY: 'Ready',
  FAILED: 'Failed',
};

type ResumeCardProps = {
  resume: ResumeListItem;
  onRename: () => void;
  onDelete: () => void;
};

/** Links to a resume through a small drawn page, with its name, status and actions below. */
export function ResumeCard({ resume, onRename, onDelete }: ResumeCardProps) {
  const { id, name, headline, status, updatedAt } = resume;

  return (
    <article className="flex flex-col gap-2.5">
      <Link
        href={`${ROUTES.RESUMES}/${id}`}
        aria-label={`Open ${headline ?? name}`}
        className={cn(
          'focus-visible:outline-focus block rounded-[0.5rem] focus-visible:outline-2 focus-visible:outline-offset-3',
          styles.link,
        )}
      >
        <PagePreview headline={headline} status={status} />
      </Link>

      <div className="flex items-start gap-1.5">
        <div className="min-w-0 flex-1">
          <h2 className="text-foreground truncate text-[0.9375rem] font-semibold">
            {name}
          </h2>
          <p
            className={cn(
              'flex items-center gap-1.5 text-[0.8125rem]',
              status === 'FAILED' ? 'text-danger' : 'text-muted',
            )}
          >
            {status !== 'GENERATING' && (
              <span
                aria-hidden="true"
                className={cn(
                  'size-1.75 shrink-0 rounded-full',
                  status === 'FAILED' ? 'bg-danger' : 'bg-success',
                )}
              />
            )}
            {STATUS_LABELS[status]}
          </p>
          {status === 'READY' && (
            <p className="text-muted truncate text-[0.8125rem]">
              Edited <RelativeTime date={updatedAt} />
            </p>
          )}
        </div>
        <ResumeCardMenu
          resumeId={id}
          resumeName={headline ?? name}
          status={status}
          onRename={onRename}
          onDelete={onDelete}
        />
      </div>
    </article>
  );
}
