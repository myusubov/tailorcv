import { z } from 'zod';

import type {
  CreateProjectRequestBody,
  ReorderProjectsRequestBody,
  UpdateProjectRequestBody,
} from '../../types/resume';
import {
  bulletListSchema,
  clearableLineSchema,
  clearableLinkSchema,
  clearableMonthSchema,
  hasAnyField,
  idOrderSchema,
  requiredLineSchema,
  toolListSchema,
} from './fields';

/** Validates a new project, which is created with only its name. */
export const createProjectSchema = z.object({
  name: requiredLineSchema({ emptyMessage: 'Enter a name', maxLength: 100 }),
}) satisfies z.ZodType<CreateProjectRequestBody>;

/**
 * Validates a change to one project; at least one field must be sent. An
 * omitted field stays as it is and an empty one is cleared. The service checks
 * the dates against each other.
 */
export const updateProjectSchema = createProjectSchema
  .partial()
  .extend({
    description: clearableLineSchema(200).optional(),
    role: clearableLineSchema(100).optional(),
    organization: clearableLineSchema(100).optional(),
    startDate: clearableMonthSchema.optional(),
    endDate: clearableMonthSchema.optional(),
    bullets: bulletListSchema.optional(),
    tools: toolListSchema.optional(),
    repoUrl: clearableLinkSchema.optional(),
    liveUrl: clearableLinkSchema.optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateProjectRequestBody>;

/** Validates a new project order; the service checks the ids themselves. */
export const reorderProjectsSchema =
  idOrderSchema satisfies z.ZodType<ReorderProjectsRequestBody>;
