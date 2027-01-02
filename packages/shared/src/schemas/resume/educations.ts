import { z } from 'zod';

import type {
  CreateEducationRequestBody,
  ReorderEducationsRequestBody,
  UpdateEducationRequestBody,
} from '../../types/resume';
import {
  clearableLineSchema,
  clearableMonthSchema,
  hasAnyField,
  idOrderSchema,
  requiredLineSchema,
  tagListSchema,
} from './fields';

/** Validates a new education, which is created with only its school. */
export const createEducationSchema = z.object({
  school: requiredLineSchema({
    emptyMessage: 'Enter a school',
    maxLength: 100,
  }),
}) satisfies z.ZodType<CreateEducationRequestBody>;

/**
 * Validates a change to one education; at least one field must be sent. An
 * omitted field stays as it is and an empty one is cleared. The service checks
 * the dates against each other.
 */
export const updateEducationSchema = createEducationSchema
  .partial()
  .extend({
    degree: clearableLineSchema(100).optional(),
    fieldOfStudy: clearableLineSchema(100).optional(),
    location: clearableLineSchema(100).optional(),
    gpa: clearableLineSchema(30).optional(),
    startDate: clearableMonthSchema.optional(),
    endDate: clearableMonthSchema.optional(),
    coursework: tagListSchema('course').optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateEducationRequestBody>;

/** Validates a new education order; the service checks the ids themselves. */
export const reorderEducationsSchema =
  idOrderSchema satisfies z.ZodType<ReorderEducationsRequestBody>;
