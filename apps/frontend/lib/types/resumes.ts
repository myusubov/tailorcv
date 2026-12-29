import type {
  BaseResumeData,
  DuplicateResumeRequestBody,
  UpdateResumeRequestBody,
} from 'shared';

export type BaseResume = {
  id: string;
  userId: string;
  name: string;
  data: BaseResumeData;
  createdAt: string;
  updatedAt: string;
};

export type UpdateResumeInput = UpdateResumeRequestBody & {
  id: string;
};

export type DuplicateResumeInput = DuplicateResumeRequestBody & {
  id: string;
};

export type GetResumeOutput = {
  id: string;
  name: string;
  status: 'GENERATING' | 'READY' | 'FAILED';
  failureReason: string | null;
  updatedAt: string;
  repositories: {
    id: string;
    githubRepoId: string;
    repoFullName: string;
    status: 'PENDING' | 'ANALYZED' | 'FAILED';
  }[];
  headline: string | null;
  summary: string | null;
  skillGroups: {
    id: string;
    title: string;
    skills: string[];
    position: number;
  }[];
  projects: {
    id: string;
    name: string;
    description: string | null;
    tools: string[];
    bullets: string[];
    repoUrl: string | null;
    position: number;
  }[];
};

export type ResumeListItem = Pick<
  GetResumeOutput,
  'id' | 'name' | 'headline' | 'status' | 'updatedAt'
>;

export type ListResumesOutput = ResumeListItem[];

export type RetryResumeOutput = {
  id: string;
};

export type ResumeProgress = {
  status: GetResumeOutput['status'];
  stage: 'reading' | 'writing' | null;
  reusedAnalysis: boolean | null;
};

export type ProgressStepState = 'waiting' | 'active' | 'done';
