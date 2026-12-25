'use client';

import type { Ref } from 'react';
import { ScrollShadow } from '@heroui/react';
import type { GitHubRepo } from 'shared';

import { GitHubRepoRow } from './github-repo-row';

const GITHUB_APP_SETTINGS_URL = 'https://github.com/settings/installations';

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

function RepoListEmpty({ searchQuery }: { searchQuery: string }) {
  if (searchQuery.trim()) {
    return (
      <p className="text-muted px-3 py-10 text-center text-sm wrap-anywhere">
        No repositories match “{searchQuery}”.
      </p>
    );
  }

  return (
    <p className="text-muted px-3 py-10 text-center text-sm text-balance">
      TailorCV can’t see any of your repositories yet. Give it access in your{' '}
      <a
        href={GITHUB_APP_SETTINGS_URL}
        target="_blank"
        rel="noreferrer"
        className="text-foreground font-medium underline underline-offset-4"
      >
        GitHub settings
      </a>
      , then reload this page.
    </p>
  );
}

function RepoListSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-1 motion-reduce:animate-none">
      {['w-32', 'w-44', 'w-28', 'w-40', 'w-36'].map((nameWidth) => (
        <div key={nameWidth} className="flex gap-3 p-3">
          <div className="bg-default mt-0.5 size-5 shrink-0 rounded-md" />
          <div className="flex flex-1 flex-col gap-2.5 pt-1">
            <div className={`bg-default h-3.5 rounded-full ${nameWidth}`} />
            <div className="bg-default h-3 w-4/5 rounded-full" />
            <div className="bg-default h-2.5 w-1/3 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
