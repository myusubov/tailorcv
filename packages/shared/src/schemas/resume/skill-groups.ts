import { z } from 'zod';

import type {
  CreateSkillGroupRequestBody,
  ReorderSkillGroupsRequestBody,
  UpdateSkillsRequestBody,
} from '../../types/resume';
import {
  hasAnyField,
  idOrderSchema,
  requiredLineSchema,
  tagListSchema,
} from './fields';

/** Validates a new skill group; skills that differ only in case are duplicates. */
export const createSkillGroupSchema = z.object({
  title: requiredLineSchema({ emptyMessage: 'Enter a title', maxLength: 50 }),
  skills: tagListSchema('skill').min(1, 'Add at least one skill'),
}) satisfies z.ZodType<CreateSkillGroupRequestBody>;

/** Validates a change to one skill group; at least one field must be sent. */
export const updateSkillGroupSchema = createSkillGroupSchema
  .partial()
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateSkillsRequestBody>;

/** Validates a new skill group order; the service checks the ids themselves. */
export const reorderSkillGroupsSchema =
  idOrderSchema satisfies z.ZodType<ReorderSkillGroupsRequestBody>;
