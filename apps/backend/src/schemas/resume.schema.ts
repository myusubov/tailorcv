import type { DuplicateResumeRequestBody } from 'shared';
import { z } from 'zod';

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

export const duplicateResumeRequestBodySchema = z.object({
  idempotencyKey: z.uuid(),
}) satisfies z.ZodType<DuplicateResumeRequestBody>;
