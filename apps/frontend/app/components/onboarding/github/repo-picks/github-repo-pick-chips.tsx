'use client';

import { Button } from '@heroui/react';
import { Icon } from '@iconify/react';

import type { GitHubRepoPicksProps } from '@/lib/types/github';

/** Renders the picked repositories as removable chips, for screens too narrow for the sheet. */
export function GitHubRepoPickChips({
  picks,
  maxPicks,
  onRemove,
}: GitHubRepoPicksProps) {
  if (picks.length === 0) return null;

  return (
    <section aria-label="Your picks" className="flex flex-col gap-2 md:hidden">
      <p className="text-muted text-xs tabular-nums">
        {picks.length} of {maxPicks} picked
      </p>
      <ul className="flex flex-wrap gap-2">
        {picks.map((repo) => (
          <li key={repo.id} className="max-w-full">
            <Button
              size="sm"
              variant="secondary"
              onPress={() => onRemove(repo.id)}
              aria-label={`Remove ${repo.name}`}
              className="max-w-full"
            >
              <span className="truncate">{repo.name}</span>
              <Icon icon="lucide:x" className="size-3.5 shrink-0" />
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
