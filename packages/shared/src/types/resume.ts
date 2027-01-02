import { ErrorCode } from './errors';
import type { WithIdempotencyKey } from './idempotency';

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

/** A change to the resume's contact; an omitted field stays and a `null` one is cleared. */
export interface UpdateContactRequestBody {
  /** The full name, shown as typed. */
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  location?: string | null;
  linkedinUrl?: string | null;
  githubUrl?: string | null;
  websiteUrl?: string | null;
}

/** A new experience; its other fields are filled in later by updates. */
export interface CreateExperienceRequestBody {
  jobTitle: string;
}

/** A change to one experience; an omitted field stays and a `null` one is cleared. */
export interface UpdateExperienceRequestBody {
  jobTitle?: string;
  company?: string | null;
  location?: string | null;
  /** A month as `YYYY-MM`. */
  startDate?: string | null;
  /** A month as `YYYY-MM`; a started experience without one is ongoing. */
  endDate?: string | null;
  bullets?: string[];
  tools?: string[];
}

/** The ids of the resume's experiences, in their new order. */
export interface ReorderExperiencesRequestBody {
  ids: string[];
}

/** A new education; its other fields are filled in later by updates. */
export interface CreateEducationRequestBody {
  school: string;
}

/** A change to one education; an omitted field stays and a `null` one is cleared. */
export interface UpdateEducationRequestBody {
  school?: string;
  degree?: string | null;
  fieldOfStudy?: string | null;
  location?: string | null;
  gpa?: string | null;
  /** A month as `YYYY-MM`. */
  startDate?: string | null;
  /** A month as `YYYY-MM`; it may be in the future, for an expected graduation. */
  endDate?: string | null;
  coursework?: string[];
}

/** The ids of the resume's educations, in their new order. */
export interface ReorderEducationsRequestBody {
  ids: string[];
}

/** A new certification; its other fields are filled in later by updates. */
export interface CreateCertificationRequestBody {
  name: string;
}

/** A change to one certification; an omitted field stays and a `null` one is cleared. */
export interface UpdateCertificationRequestBody {
  name?: string;
  issuer?: string | null;
  url?: string | null;
  /** A month as `YYYY-MM`. */
  issueDate?: string | null;
  /** A month as `YYYY-MM`; it may be in the future. */
  expirationDate?: string | null;
}

/** The ids of the resume's certifications, in their new order. */
export interface ReorderCertificationsRequestBody {
  ids: string[];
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

/** A new spoken language; the server places it last. */
export interface CreateLanguageRequestBody {
  language: string;
  level?: string | null;
}

/** A change to one language; an omitted field stays and a `null` one is cleared. */
export interface UpdateLanguageRequestBody {
  language?: string;
  level?: string | null;
}

/** The ids of the resume's spoken languages, in their new order. */
export interface ReorderLanguagesRequestBody {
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

export type DuplicateResumeRequestBody = WithIdempotencyKey;

/** The sections of a resume, listed in the order a new resume starts with. */
export const RESUME_SECTIONS = [
  'contact',
  'headline',
  'summary',
  'skills',
  'projects',
  'experience',
  'education',
  'certifications',
  'languages',
] as const;

/** The name of one section of a resume. */
export type ResumeSection = (typeof RESUME_SECTIONS)[number];

/** The resume's sections in their new order. */
export interface UpdateSectionOrderRequestBody {
  sectionOrder: ResumeSection[];
}

/** Failure reasons a resume can be retried from, for both the server and the screen. */
export const RETRYABLE_FAILURE_REASONS: ErrorCode[] = [
  ErrorCode.SERVICE_UNAVAILABLE,
  ErrorCode.GITHUB_REPO_ANALYSIS_FAILED,
  ErrorCode.GITHUB_APP_SUSPENDED,
  ErrorCode.INTERNAL_ERROR,
];
