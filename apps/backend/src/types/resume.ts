import type {
  CreateExperienceRequestBody,
  CreateLanguageRequestBody,
  CreateProjectRequestBody,
  CreateResumeResponse,
  CreateSkillGroupRequestBody,
  DuplicateResumeRequestBody,
  ErrorCode,
  PatchResumeRequestBody,
  ReorderExperiencesRequestBody,
  ReorderLanguagesRequestBody,
  ReorderProjectsRequestBody,
  ReorderSkillGroupsRequestBody,
  UpdateExperienceRequestBody,
  UpdateLanguageRequestBody,
  UpdateProjectRequestBody,
  UpdateSectionOrderRequestBody,
  UpdateSkillsRequestBody,
  WithIdempotencyKey,
} from 'shared';

import type {
  ResumeRepositoryStatus,
  ResumeStatus,
} from '../../prisma/generated/client/client.js';
import type { GeneratedResumeContent } from './resume-content';

export type CreateResumeInput = WithIdempotencyKey<{
  userId: string;
  repos: { id: number; fullName: string }[];
}>;

export type CreateResumeOutput = CreateResumeResponse;

export type EnqueueResumeGenerationInput = {
  resumeId: string;
};

export type RemoveResumeGenerationJobInput = {
  resumeId: string;
};

export type GetResumeGenerationProgressInput = {
  resumeId: string;
};

export type ResumeGenerationJobData = {
  resumeId: string;
};

export type ResumeStage = 'reading' | 'writing';

export type ResumeStageReport = {
  stage: ResumeStage;
  /** True when this run used the stored analysis instead of reading GitHub. */
  reusedAnalysis: boolean;
};

/**
 * One message of the resume stream. `status` is missing only if the row is gone.
 * `stage` and `reusedAnalysis` are `null` together, when there is no stage.
 */
export type ResumeStreamMessage = {
  status: ResumeStatus | undefined;
  stage: ResumeStage | null;
  reusedAnalysis: boolean | null;
};

export type GenerateResumeInput = {
  resumeId: string;
  reportStage: (report: ResumeStageReport) => Promise<void>;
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

export type ListResumesForUserInput = {
  userId: string;
};

export type ResumeOwnerInput = {
  resumeId: string;
  userId: string;
};

export type ProjectInput = ResumeOwnerInput & { projectId: string };

export type CreateProjectInput = WithIdempotencyKey<
  CreateProjectRequestBody & ResumeOwnerInput
>;

export type UpdateProjectInput = UpdateProjectRequestBody & ProjectInput;

export type ReorderProjectsInput = ReorderProjectsRequestBody &
  ResumeOwnerInput;

export type ExperienceInput = ResumeOwnerInput & { experienceId: string };

export type CreateExperienceInput = WithIdempotencyKey<
  CreateExperienceRequestBody & ResumeOwnerInput
>;

export type ReorderExperiencesInput = ReorderExperiencesRequestBody &
  ResumeOwnerInput;

export type UpdateExperienceInput = UpdateExperienceRequestBody &
  ExperienceInput;

/** A left-out date keeps the stored one, and `null` clears it. */
export type CheckDatesInput = {
  startDate?: string | null;
  endDate?: string | null;
  stored: { startDate: Date | null; endDate: Date | null };
};

export type LanguageInput = ResumeOwnerInput & { languageId: string };

export type CreateLanguageInput = WithIdempotencyKey<
  CreateLanguageRequestBody & ResumeOwnerInput
>;

export type UpdateLanguageInput = UpdateLanguageRequestBody & LanguageInput;

export type ReorderLanguagesInput = ReorderLanguagesRequestBody &
  ResumeOwnerInput;

export type UpdateResumeInput = PatchResumeRequestBody & ResumeOwnerInput;

/** A new section order, with the resume and the user asking for it. */
export type UpdateSectionOrderInput = UpdateSectionOrderRequestBody &
  ResumeOwnerInput;

export type CreateSkillGroupInput = WithIdempotencyKey<
  CreateSkillGroupRequestBody & ResumeOwnerInput
>;

export type UpdateSkillsInput = UpdateSkillsRequestBody &
  ResumeOwnerInput & { skillGroupId: string };

export type ReorderSkillGroupsInput = ReorderSkillGroupsRequestBody &
  ResumeOwnerInput;

export type DeleteResumeInput = ResumeOwnerInput;

export type DeleteSkillGroupInput = ResumeOwnerInput & {
  skillGroupId: string;
};

export type DuplicateResumeInput = DuplicateResumeRequestBody &
  ResumeOwnerInput;

export type SaveResumeContentInput = {
  resumeId: string;
  userId: string;
  content: GeneratedResumeContent;
};
