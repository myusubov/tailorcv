import type {
  CreateResumeResponse,
  FetchGithubReposResponse,
  GitHubConnectionResponse,
  GitHubRepo,
} from 'shared';

export type GetGithubConnectionOutput = GitHubConnectionResponse | null;

export type GetGithubReposOutput = FetchGithubReposResponse;

export interface InitiateGithubAuthOutput {
  authUrl: string;
}

export type AnalyzeGithubReposInput = {
  repos: { id: number; fullName: string }[];
  idempotencyKey: string;
};

export type AnalyzeGithubReposOutput = CreateResumeResponse;

export interface GitHubRepoPicksProps {
  picks: GitHubRepo[];
  maxPicks: number;
  onRemove: (repoId: number) => void;
}
