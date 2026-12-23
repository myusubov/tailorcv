'use server';

import { backendRequest } from '@/lib/api/backend';
import type {
  AnalyzeGithubReposInput,
  AnalyzeGithubReposOutput,
  InitiateGithubAuthOutput,
} from '@/lib/types/github';

export async function initiateGithubAuth() {
  return backendRequest<InitiateGithubAuthOutput>('auth/github', {
    method: 'POST',
  });
}

export async function analyzeGithubRepos(input: AnalyzeGithubReposInput) {
  return backendRequest<AnalyzeGithubReposOutput>('auth/github/analyze', {
    method: 'POST',
    body: input,
  });
}
