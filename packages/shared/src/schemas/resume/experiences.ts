import { z } from 'zod';

import type {
  CreateExperienceRequestBody,
  ReorderExperiencesRequestBody,
  UpdateExperienceRequestBody,
} from '../../types/resume';
import {
  bulletListSchema,
  clearableLineSchema,
  clearableMonthSchema,
  hasAnyField,
  idOrderSchema,
  requiredLineSchema,
  toolListSchema,
} from './fields';

/** Validates a new experience, which is created with only its job title. */
export const createExperienceSchema = z.object({
  jobTitle: requiredLineSchema({
    emptyMessage: 'Enter a job title',
    maxLength: 100,
  }),
}) satisfies z.ZodType<CreateExperienceRequestBody>;

/**
 * Validates a change to one experience; at least one field must be sent. An
 * omitted field stays as it is and an empty one is cleared. The service checks
 * the dates against each other.
 */
export const updateExperienceSchema = createExperienceSchema
  .partial()
  .extend({
    company: clearableLineSchema(100).optional(),
    location: clearableLineSchema(100).optional(),
    startDate: clearableMonthSchema.optional(),
    endDate: clearableMonthSchema.optional(),
    bullets: bulletListSchema.optional(),
    tools: toolListSchema.optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateExperienceRequestBody>;

/** Validates a new experience order; the service checks the ids themselves. */
export const reorderExperiencesSchema =
  idOrderSchema satisfies z.ZodType<ReorderExperiencesRequestBody>;
