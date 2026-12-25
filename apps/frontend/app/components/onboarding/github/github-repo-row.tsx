'use client';

import { Checkbox, cn } from '@heroui/react';
import { formatDistanceToNow } from 'date-fns';
import type { GitHubRepo } from 'shared';

import { LANGUAGE_COLORS } from '@/lib/constants/github';

interface GitHubRepoRowProps {
  repo: GitHubRepo;
  isSelected: boolean;
  isDisabled: boolean;
  onToggle: () => void;
}

/** Renders one repository as a full-width checkbox row. */
export function GitHubRepoRow({
  repo,
  isSelected,
  isDisabled,
  onToggle,
}: GitHubRepoRowProps) {
  return (
    <Checkbox
      isSelected={isSelected}
      isDisabled={isDisabled}
      onChange={onToggle}
      className={cn(
        'w-full rounded-xl transition-colors',
        isSelected ? 'bg-accent/8' : !isDisabled && 'hover:bg-default',
      )}
    >
      <Checkbox.Content className="w-full items-start gap-3 p-3">
        <Checkbox.Control className="mt-0.5 size-5">
          <Checkbox.Indicator />
        </Checkbox.Control>

        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="flex items-center gap-2">
            <span className="truncate text-[0.9375rem] leading-snug font-semibold">
              {repo.name}
            </span>
            {repo.private && <RepoTag>Private</RepoTag>}
            {repo.fork && <RepoTag>Fork</RepoTag>}
          </span>

          {repo.description && (
            <span className="text-muted truncate text-sm font-normal">
              {repo.description}
            </span>
          )}

          <span className="text-muted flex items-center gap-3 text-xs font-normal">
            {repo.language && (
              <span className="flex items-center gap-1.5">
                <span
                  className="size-2 rounded-full"
                  style={{
                    backgroundColor:
                      LANGUAGE_COLORS[repo.language] ?? '#6e7681',
                  }}
                />
                {repo.language}
              </span>
            )}
            {repo.pushed_at && (
              <span>
                Updated{' '}
                {formatDistanceToNow(new Date(repo.pushed_at), {
                  addSuffix: true,
                })}
              </span>
            )}
          </span>
        </span>
      </Checkbox.Content>
    </Checkbox>
  );
}

function RepoTag({ children }: { children: string }) {
  return (
    <span className="border-muted/40 text-muted shrink-0 rounded-md border px-1.5 text-xs font-medium">
      {children}
    </span>
  );
}
