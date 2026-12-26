import type { AnalyzedGithubRepository } from 'shared';

export type StoreAnalysesInput = {
  userId: string;
  summaries: AnalyzedGithubRepository[];
};

export type GetStoredAnalysesInput = {
  userId: string;
  repoIds: string[];
};

export type ListAnalysesForUserInput = {
  userId: string;
};

export type AnalysisListItem = Pick<
  AnalyzedGithubRepository['repository'],
  'name' | 'description' | 'htmlUrl' | 'language'
> & {
  id: string;
  primaryTechnologies: string[];
  /** Holds only technologies that are not also primary. */
  relatedTechnologies: string[];
  analyzedAt: Date;
};
