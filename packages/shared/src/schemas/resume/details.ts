import { z } from 'zod';

import type {
  PatchResumeRequestBody,
  RenameResumeRequestBody,
} from '../../types/resume';
import { clearableLineSchema, hasAnyField } from './fields';

// The rename form shows these messages; the backend returns them in its error details.
export const renameResumeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter a name')
    .max(100, 'Use 100 characters or fewer'),
}) satisfies z.ZodType<RenameResumeRequestBody>;

/** Validates a change to the resume's own fields; an emptied field becomes `null`. */
export const patchResumeRequestBodySchema = z
  .object({
    name: renameResumeSchema.shape.name.optional(),
    headline: clearableLineSchema(200).optional(),
    summary: z
      .string()
      .trim()
      .max(1000, 'Use 1000 characters or fewer')
      .transform((value) => value || null)
      .nullable()
      .optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<PatchResumeRequestBody>;
