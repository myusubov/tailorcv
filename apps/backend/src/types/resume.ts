import type { CreateResumeResponse, ErrorCode } from 'shared';

import type {
  ResumeRepositoryStatus,
  ResumeStatus,
} from '../../prisma/generated/client/client.js';
import type { GeneratedResumeContent } from './resume-content';

export type CreateResumeInput = {
  userId: string;
  idempotencyKey: string;
  repos: { id: number; fullName: string }[];
};

export type CreateResumeOutput = CreateResumeResponse;

export type EnqueueResumeGenerationInput = {
  resumeId: string;
};

export type RemoveResumeGenerationJobInput = {
  resumeId: string;
};

export type GetResumeGenerationStageInput = {
  resumeId: string;
};

export type ResumeGenerationJobData = {
  resumeId: string;
};

export type ResumeStage = 'reading' | 'writing';

/** One message of the resume stream. `status` is missing only if the row is gone. */
export type ResumeStreamMessage = {
  status: ResumeStatus | undefined;
  stage: ResumeStage | null;
};

export type GenerateResumeInput = {
  resumeId: string;
  reportStage: (stage: ResumeStage) => Promise<void>;
};

export type MarkResumeFailedInput = {
  resumeId: string;
  failureReason: ErrorCode;
};

export type FailResumeGenerationInput = {
  resumeId: string;
  error: unknown;
};

export type GetResumeByIdForWorkerInput = {
  resumeId: string;
};

export type UpdateResumeRepositoriesStatusInput = {
  resumeId: string;
  status: ResumeRepositoryStatus;
  githubRepoIds: string[];
};

export type ResetFailedResumeInput = {
  resumeId: string;
  userId: string;
};

export type RetryResumeGenerationInput = {
  resumeId: string;
  userId: string;
};

export type GetResumeForUserInput = {
  resumeId: string;
  userId: string;
};

export type SaveResumeContentInput = {
  resumeId: string;
  userId: string;
  content: GeneratedResumeContent;
};
