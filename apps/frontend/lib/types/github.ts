import type {
  CreateResumeResponse,
  FetchGithubReposResponse,
  GitHubConnectionResponse,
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
