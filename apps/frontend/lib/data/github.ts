import 'server-only';

import { backendRequest } from '@/lib/api/backend';
import type {
  GetGithubConnectionOutput,
  GetGithubReposOutput,
} from '@/lib/types/github';

export function getGithubConnection() {
  return backendRequest<GetGithubConnectionOutput>('auth/github/connection');
}

export function getGithubRepos() {
  return backendRequest<GetGithubReposOutput>('auth/github/repos');
}
