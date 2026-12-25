'use client';

import type { Ref } from 'react';
import { ScrollShadow } from '@heroui/react';
import type { GitHubRepo } from 'shared';

import { GitHubRepoRow } from './github-repo-row';
import { RepoListEmpty } from './repo-list-empty';
import { RepoListSkeleton } from './repo-list-skeleton';

interface GitHubRepoListProps {
  /** Focusable, so focus has somewhere to go when a pick's remove button disappears. */
  ref: Ref<HTMLDivElement>;
  repos: GitHubRepo[];
  searchQuery: string;
  isLoading: boolean;
  selectedRepoIds: ReadonlySet<number>;
  isSelectionFull: boolean;
  onToggleRepo: (repoId: number) => void;
}

/** Renders the scrolling repository list, or its loading or empty state. */
export function GitHubRepoList({
  ref,
  repos,
  searchQuery,
  isLoading,
  selectedRepoIds,
  isSelectionFull,
  onToggleRepo,
}: GitHubRepoListProps) {
  return (
    <ScrollShadow hideScrollBar className="-mx-3 min-h-0 flex-1">
      <div
        ref={ref}
        role="group"
        aria-label="Repositories"
        aria-busy={isLoading}
        tabIndex={-1}
        className="outline-none"
      >
        {isLoading ? (
          <RepoListSkeleton />
        ) : repos.length === 0 ? (
          <RepoListEmpty searchQuery={searchQuery} />
        ) : (
          <ul className="flex flex-col gap-1">
            {repos.map((repo) => {
              const isSelected = selectedRepoIds.has(repo.id);

              return (
                <li key={repo.id}>
                  <GitHubRepoRow
                    repo={repo}
                    isSelected={isSelected}
                    isDisabled={isSelectionFull && !isSelected}
                    onToggle={() => onToggleRepo(repo.id)}
                  />
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </ScrollShadow>
  );
}
