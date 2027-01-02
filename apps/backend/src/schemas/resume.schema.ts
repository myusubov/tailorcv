import {
  createExperienceSchema,
  createLanguageSchema,
  createProjectSchema,
  createSkillGroupSchema,
  type DuplicateResumeRequestBody,
} from 'shared';
import { z } from 'zod';

import { idempotencyKeyShape } from './idempotency.schema';

export const resumeIdParamsSchema = z.object({
  // Not z.uuid(): a malformed id must give 404 like any unknown resume, not 400.
  id: z.string(),
});

/** Validates the path of one skill group in a resume. */
export const skillGroupParamsSchema = resumeIdParamsSchema.extend({
  skillGroupId: z.string(),
});

/** Validates the path of one project in a resume. */
export const projectParamsSchema = resumeIdParamsSchema.extend({
  projectId: z.string(),
});

/** Validates the path of one experience in a resume. */
export const experienceParamsSchema = resumeIdParamsSchema.extend({
  experienceId: z.string(),
});

/** Validates the path of one spoken language in a resume. */
export const languageParamsSchema = resumeIdParamsSchema.extend({
  languageId: z.string(),
});

export const duplicateResumeRequestBodySchema = z.object(
  idempotencyKeyShape,
) satisfies z.ZodType<DuplicateResumeRequestBody>;

// The key is added here, not in `shared`: the update schemas are built from those.
/** Validates a new skill group and its idempotency key. */
export const createSkillGroupRequestBodySchema =
  createSkillGroupSchema.extend(idempotencyKeyShape);

/** Validates a new project and its idempotency key. */
export const createProjectRequestBodySchema =
  createProjectSchema.extend(idempotencyKeyShape);

/** Validates a new experience and its idempotency key. */
export const createExperienceRequestBodySchema =
  createExperienceSchema.extend(idempotencyKeyShape);

/** Validates a new spoken language and its idempotency key. */
export const createLanguageRequestBodySchema =
  createLanguageSchema.extend(idempotencyKeyShape);
