import { z } from 'zod';

import type { UpdateContactRequestBody } from '../../types/resume';
import {
  clearableLineSchema,
  clearableLinkSchema,
  hasAnyField,
} from './fields';

// LinkedIn's share links add a language or tracking after the username.
const LINKEDIN_PROFILE =
  /^https?:\/\/([a-z]{2,3}\.)?linkedin\.com\/in\/[^\s/?#]+([/?#]\S*)?$/i;
const GITHUB_PROFILE = /^https?:\/\/(www\.)?github\.com\/[a-z\d_-]{1,39}\/?$/i;

const isPhone = (value: string) => {
  const digitCount = value.replace(/\D/g, '').length;
  return /^\+?[\d\s().-]+$/.test(value) && digitCount >= 7 && digitCount <= 15;
};

/**
 * Validates a change to the resume's contact; at least one field must be sent.
 * An omitted field stays as it is and an empty one is cleared.
 */
export const updateContactSchema = z
  .object({
    name: clearableLineSchema(100).optional(),
    email: clearableLineSchema(254)
      .pipe(z.email('Enter a valid email').nullable())
      .optional(),
    phone: clearableLineSchema(30)
      .pipe(z.string().refine(isPhone, 'Enter a valid phone number').nullable())
      .optional(),
    location: clearableLineSchema(100).optional(),
    linkedinUrl: clearableLineSchema(500)
      .pipe(
        z
          .string()
          .regex(
            LINKEDIN_PROFILE,
            'Enter a link like https://linkedin.com/in/username',
          )
          .transform((link) => link.split('?')[0])
          .nullable(),
      )
      .optional(),
    githubUrl: clearableLineSchema(200)
      .pipe(
        z
          .string()
          .regex(
            GITHUB_PROFILE,
            'Enter a link like https://github.com/username',
          )
          .nullable(),
      )
      .optional(),
    websiteUrl: clearableLinkSchema.optional(),
  })
  .refine(
    hasAnyField,
    'Nothing to change',
  ) satisfies z.ZodType<UpdateContactRequestBody>;
