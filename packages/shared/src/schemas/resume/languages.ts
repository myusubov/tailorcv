import { z } from 'zod';

import type {
  CreateLanguageRequestBody,
  ReorderLanguagesRequestBody,
  UpdateLanguageRequestBody,
} from '../../types/resume';
import {
  clearableLineSchema,
  hasAnyField,
  idOrderSchema,
  requiredLineSchema,
} from './fields';

/** Validates a new spoken language; an empty level is stored as `null`. */
export const createLanguageSchema = z.object({
  language: requiredLineSchema({
    emptyMessage: 'Enter a language',
    maxLength: 50,
  }),
  level: clearableLineSchema(50).optional(),
}) satisfies z.ZodType<CreateLanguageRequestBody>;

/** Validates a change to one language; at least one field must be sent. */
export const updateLanguageSchema = createLanguageSchema
  .partial()
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateLanguageRequestBody>;

/** Validates a new language order; the service checks the ids themselves. */
export const reorderLanguagesSchema =
  idOrderSchema satisfies z.ZodType<ReorderLanguagesRequestBody>;
