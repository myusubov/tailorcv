import { Card } from '@heroui/react';
import { formatDistanceToNow } from 'date-fns';

import { LANGUAGE_COLORS } from '@/lib/constants/github';
import type { AnalysisListItem } from '@/lib/types/analyses';

import { ProjectCardMenu } from './project-card-menu';
import { ProjectTechnologies } from './project-technologies';

/** Shows one analyzed repository: what it is, what it uses and when it was last analyzed. */
export function ProjectCard({ project }: { project: AnalysisListItem }) {
  const {
    name,
    description,
    htmlUrl,
    language,
    primaryTechnologies,
    relatedTechnologies,
    analyzedAt,
  } = project;

  return (
    <Card className="h-full min-h-54 p-5">
      <div className="flex items-start gap-2">
        <h2 className="text-foreground min-w-0 flex-1 truncate text-base font-semibold">
          {name}
        </h2>
        <ProjectCardMenu name={name} htmlUrl={htmlUrl} />
      </div>

      {description && (
        <p className="text-muted line-clamp-2 text-sm">{description}</p>
      )}

      <ProjectTechnologies
        primaryTechnologies={primaryTechnologies}
        relatedTechnologies={relatedTechnologies}
      />

      <div className="text-muted mt-auto flex items-center gap-3 text-[0.8125rem]">
        {language && (
          <span className="flex shrink-0 items-center gap-1.5">
            <span
              aria-hidden="true"
              className="size-2 rounded-full"
              style={{
                backgroundColor: LANGUAGE_COLORS[language] ?? '#6e7681',
              }}
            />
            {language}
          </span>
        )}
        {/* The server and the browser can round the time differently. */}
        <time
          suppressHydrationWarning
          dateTime={analyzedAt}
          className="truncate"
        >
          Analyzed{' '}
          {formatDistanceToNow(new Date(analyzedAt), { addSuffix: true })}
        </time>
      </div>
    </Card>
  );
}
