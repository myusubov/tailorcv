'use server';

import { backendRequest } from '@/lib/api/backend';
import type { RetryResumeOutput } from '@/lib/types/resumes';

export async function retryResume(id: string) {
  return backendRequest<RetryResumeOutput>(
    `resumes/${encodeURIComponent(id)}/retry`,
    { method: 'POST' },
  );
}
