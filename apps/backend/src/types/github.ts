import type { AnalyzeGithubReposResponse } from 'shared';

// Part of the analyze response the frontend also reads, so they live in
// `shared`. Re-exported so backend modules keep importing them from here.
export type { CandidateFileContent, GithubRepositoryMetadata } from 'shared';

export interface FetchRepoFileInput {
  accessToken: string;
  owner: string;
  repo: string;
  path: string;
}

export interface FetchRepositoryTreeInput {
  accessToken: string;
  owner: string;
  repo: string;
  treeRef: string;
}

export interface AnalyzeGithubRepositoriesInput {
  clerkUserId: string;
  accessToken: string;
  repoIds: number[];
}

export type AnalyzeGithubRepositoriesOutput = AnalyzeGithubReposResponse;

export interface VerifyGithubUserCanAccessInstallationInput {
  userAccessToken: string;
  installationId: string;
}
