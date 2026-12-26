import 'server-only';

import { backendRequest } from '@/lib/api/backend';
import type { GetResumeOutput, ListResumesOutput } from '@/lib/types/resumes';

export function listResumes() {
  return backendRequest<ListResumesOutput>('resumes');
}

export function getResume(id: string) {
  return backendRequest<GetResumeOutput>(`resumes/${encodeURIComponent(id)}`);
}
