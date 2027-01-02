import { z } from 'zod';

import type {
  CreateCertificationRequestBody,
  ReorderCertificationsRequestBody,
  UpdateCertificationRequestBody,
} from '../../types/resume';
import {
  clearableLineSchema,
  clearableLinkSchema,
  clearableMonthSchema,
  hasAnyField,
  idOrderSchema,
  requiredLineSchema,
} from './fields';

/** Validates a new certification, which is created with only its name. */
export const createCertificationSchema = z.object({
  name: requiredLineSchema({ emptyMessage: 'Enter a name', maxLength: 100 }),
}) satisfies z.ZodType<CreateCertificationRequestBody>;

/**
 * Validates a change to one certification; at least one field must be sent. An
 * omitted field stays as it is and an empty one is cleared. The service checks
 * the dates against each other.
 */
export const updateCertificationSchema = createCertificationSchema
  .partial()
  .extend({
    issuer: clearableLineSchema(100).optional(),
    url: clearableLinkSchema.optional(),
    issueDate: clearableMonthSchema.optional(),
    expirationDate: clearableMonthSchema.optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateCertificationRequestBody>;

/** Validates a new certification order; the service checks the ids themselves. */
export const reorderCertificationsSchema =
  idOrderSchema satisfies z.ZodType<ReorderCertificationsRequestBody>;
