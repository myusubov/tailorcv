import 'server-only';

import { backendRequest } from '@/lib/api/backend';
import type { GetResumeOutput } from '@/lib/types/resumes';

export function getResume(id: string) {
  return backendRequest<GetResumeOutput>(`resumes/${encodeURIComponent(id)}`);
}
