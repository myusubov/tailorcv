import type {
  CreateResumeResponse,
  FetchGithubReposResponse,
  GitHubConnectionResponse,
  GitHubRepo,
  WithIdempotencyKey,
} from 'shared';

export type GetGithubConnectionOutput = GitHubConnectionResponse | null;

export type GetGithubReposOutput = FetchGithubReposResponse;

export interface InitiateGithubAuthOutput {
  authUrl: string;
}

export type AnalyzeGithubReposInput = WithIdempotencyKey<{
  repos: { id: number; fullName: string }[];
}>;

export type AnalyzeGithubReposOutput = CreateResumeResponse;

export interface GitHubRepoPicksProps {
  picks: GitHubRepo[];
  maxPicks: number;
  onRemove: (repoId: number) => void;
}
