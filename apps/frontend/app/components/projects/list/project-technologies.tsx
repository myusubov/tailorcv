'use client';

import { useState } from 'react';
import { Chip } from '@heroui/react';

import type { AnalysisListItem } from '@/lib/types/analyses';

const COLLAPSED_COUNT = 5;

type ProjectTechnologiesProps = Pick<
  AnalysisListItem,
  'primaryTechnologies' | 'relatedTechnologies'
>;

/** Shows primary technologies filled, then related ones outlined. Extra ones stay hidden until expanded. */
export function ProjectTechnologies({
  primaryTechnologies,
  relatedTechnologies,
}: ProjectTechnologiesProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  const technologies = [
    ...primaryTechnologies.map((name) => ({ name, isPrimary: true })),
    ...relatedTechnologies.map((name) => ({ name, isPrimary: false })),
  ];
  const hiddenCount = technologies.length - COLLAPSED_COUNT;
  const shown = isExpanded
    ? technologies
    : technologies.slice(0, COLLAPSED_COUNT);

  if (technologies.length === 0) return null;

  return (
    <ul aria-label="Technologies" className="flex flex-wrap gap-1.5">
      {shown.map(({ name, isPrimary }) => (
        <li key={name} className="flex">
          {/* Not `variant`: in HeroUI 3.2.3, chips take the last rendered chip's variant on a re-render. */}
          <Chip
            size="sm"
            className={
              isPrimary
                ? undefined
                : 'border-border text-muted border bg-transparent'
            }
          >
            {name}
          </Chip>
        </li>
      ))}
      {hiddenCount > 0 && (
        <li className="flex">
          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-muted hover:text-foreground focus-visible:outline-focus cursor-pointer rounded-md px-1 text-xs font-medium transition-colors focus-visible:outline-2"
          >
            {isExpanded ? 'Show less' : `+${hiddenCount} more`}
          </button>
        </li>
      )}
    </ul>
  );
}
