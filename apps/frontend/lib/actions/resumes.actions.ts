'use server';

import { backendRequest } from '@/lib/api/backend';
import type {
  DuplicateResumeInput,
  ResumeListItem,
  RetryResumeOutput,
  UpdateResumeInput,
} from '@/lib/types/resumes';

export async function updateResume({ id, ...body }: UpdateResumeInput) {
  return backendRequest<ResumeListItem>(`resumes/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body,
  });
}

export async function duplicateResume({ id, ...body }: DuplicateResumeInput) {
  return backendRequest<ResumeListItem>(
    `resumes/${encodeURIComponent(id)}/duplicate`,
    { method: 'POST', body },
  );
}

export async function deleteResume(id: string) {
  return backendRequest<null>(`resumes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function retryResume(id: string) {
  return backendRequest<RetryResumeOutput>(
    `resumes/${encodeURIComponent(id)}/retry`,
    { method: 'POST' },
  );
}
