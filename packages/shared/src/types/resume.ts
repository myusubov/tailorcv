import { ErrorCode } from './errors';

export interface CreateResumeResponse {
  id: string;
}

export interface RenameResumeRequestBody {
  name: string;
}

/** A change to the resume's own fields; an omitted field stays as it is. */
export interface PatchResumeRequestBody {
  name?: string;
  headline?: string | null;
  summary?: string | null;
}

/** A new project; its other fields are filled in later by updates. */
export interface CreateProjectRequestBody {
  name: string;
}

/** A change to one project; an omitted field stays and a `null` one is cleared. */
export interface UpdateProjectRequestBody {
  name?: string;
  description?: string | null;
  role?: string | null;
  organization?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  bullets?: string[];
  tools?: string[];
  repoUrl?: string | null;
  liveUrl?: string | null;
}

/** The ids of the resume's projects, in their new order. */
export interface ReorderProjectsRequestBody {
  ids: string[];
}

/** A new skill group; the server places it last. */
export interface CreateSkillGroupRequestBody {
  title: string;
  skills: string[];
}

/** A change to one skill group; an omitted field stays as it is. */
export interface UpdateSkillsRequestBody {
  title?: string;
  skills?: string[];
}

/** The ids of the resume's skill groups, in their new order. */
export interface ReorderSkillGroupsRequestBody {
  ids: string[];
}

export interface DuplicateResumeRequestBody {
  idempotencyKey: string;
}

/** Failure reasons a resume can be retried from, for both the server and the screen. */
export const RETRYABLE_FAILURE_REASONS: ErrorCode[] = [
  ErrorCode.SERVICE_UNAVAILABLE,
  ErrorCode.GITHUB_REPO_ANALYSIS_FAILED,
  ErrorCode.GITHUB_APP_SUSPENDED,
  ErrorCode.INTERNAL_ERROR,
];
