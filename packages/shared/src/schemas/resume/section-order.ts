import { z } from 'zod';

import { RESUME_SECTIONS } from '../../types/resume';
import type { UpdateSectionOrderRequestBody } from '../../types/resume';

/** Validates a new section order: every resume section, each exactly once. */
export const updateSectionOrderSchema = z.object({
  sectionOrder: z
    .array(z.enum(RESUME_SECTIONS))
    .length(RESUME_SECTIONS.length, 'Every section must be listed')
    .refine(
      (order) => new Set(order).size === order.length,
      'A section is listed twice',
    ),
}) satisfies z.ZodType<UpdateSectionOrderRequestBody>;
