'use client';

import { useMemo, useRef, useState } from 'react';
import { Button, Label, SearchField, Spinner } from '@heroui/react';
import { parseAsString, useQueryState } from 'nuqs';
import type { GitHubRepo } from 'shared';

import type { GetGithubReposOutput } from '@/lib/types/github';

import { GitHubRepoList } from './repo-list/github-repo-list';
import { GitHubRepoPickChips } from './repo-picks/github-repo-pick-chips';
import { GitHubRepoPicksSheet } from './repo-picks/github-repo-picks-sheet';

const MAX_REPOS = 3;

interface GitHubRepoSelectionViewProps {
  repos: GetGithubReposOutput;
  onAnalyze: (picks: GitHubRepo[]) => void;
  isLoading?: boolean;
  isReposLoading: boolean;
}

/** Coordinates repository search, the picks and the handoff that creates the resume. */
export function GitHubRepoSelectionView({
  repos,
  onAnalyze,
  isLoading,
  isReposLoading,
}: GitHubRepoSelectionViewProps) {
  const [selectedRepoIds, setSelectedRepoIds] = useState<ReadonlySet<number>>(
    new Set(),
  );
  const [searchQuery, setSearchQuery] = useQueryState(
    'q',
    parseAsString.withDefault('').withOptions({
      history: 'replace',
      shallow: true,
    }),
  );
  const listRef = useRef<HTMLDivElement>(null);

  const filteredRepos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return repos.repositories;
    return repos.repositories.filter(
      (repo) =>
        repo.name.toLowerCase().includes(query) ||
        repo.description?.toLowerCase().includes(query) ||
        repo.language?.toLowerCase().includes(query),
    );
  }, [repos.repositories, searchQuery]);

  // Built from the ids, so the picks keep the order they were chosen in.
  const picks = Array.from(selectedRepoIds).flatMap(
    (id) => repos.repositories.find((repo) => repo.id === id) ?? [],
  );
  const isSelectionFull = picks.length >= MAX_REPOS;

  const toggleRepo = (repoId: number) => {
    setSelectedRepoIds((previous) => {
      // A refetch can drop a picked repository, which must not keep using a slot.
      const next = new Set(
        Array.from(previous).filter((id) =>
          repos.repositories.some((repo) => repo.id === id),
        ),
      );
      if (next.has(repoId)) {
        next.delete(repoId);
      } else if (next.size < MAX_REPOS) {
        next.add(repoId);
      }
      return next;
    });
  };

  const removePick = (repoId: number) => {
    toggleRepo(repoId);
    listRef.current?.focus({ preventScroll: true });
  };

  return (
    <div className="flex min-h-svh items-center justify-center p-4 md:px-6 md:py-10">
      <div className="auth-card border-border bg-surface flex h-[calc(100svh-2rem)] min-h-130 w-full max-w-md overflow-hidden rounded-2xl border md:h-[calc(100svh-5rem)] md:max-h-170 md:max-w-230">
        <div className="flex min-w-0 flex-1 flex-col gap-5 p-5.5 md:w-5/9 md:flex-none md:p-8">
          <div className="flex flex-col gap-2">
            <h1 className="auth-display text-foreground text-[1.75rem] leading-[1.05] text-balance">
              Pick your best work
            </h1>
            <p aria-live="polite" className="text-muted text-[0.9375rem]">
              {isSelectionFull
                ? `That’s ${MAX_REPOS}, the most you can pick. Remove one to swap it for another.`
                : `Choose up to ${MAX_REPOS} repositories. TailorCV writes your resume from what’s in them.`}
            </p>
          </div>

          <SearchField
            fullWidth
            name="repository-search"
            value={searchQuery}
            onChange={setSearchQuery}
          >
            <Label className="sr-only">Search repositories</Label>
            <SearchField.Group className="h-11">
              <SearchField.SearchIcon />
              <SearchField.Input placeholder="Search repositories" />
              <SearchField.ClearButton />
            </SearchField.Group>
          </SearchField>

          <GitHubRepoList
            ref={listRef}
            repos={filteredRepos}
            searchQuery={searchQuery}
            isLoading={isReposLoading}
            selectedRepoIds={selectedRepoIds}
            isSelectionFull={isSelectionFull}
            onToggleRepo={toggleRepo}
          />

          <GitHubRepoPickChips
            picks={picks}
            maxPicks={MAX_REPOS}
            onRemove={removePick}
          />

          <Button
            fullWidth
            isDisabled={picks.length === 0}
            isPending={isLoading}
            onPress={() => onAnalyze(picks)}
            className="rounded-field h-11.5 shrink-0 text-base font-semibold"
          >
            {({ isPending }) => (
              <>
                {isPending && <Spinner color="current" size="sm" />}
                {isPending ? 'Creating your resume...' : 'Create my resume'}
              </>
            )}
          </Button>
        </div>

        <GitHubRepoPicksSheet
          picks={picks}
          maxPicks={MAX_REPOS}
          onRemove={removePick}
        />
      </div>
    </div>
  );
}
