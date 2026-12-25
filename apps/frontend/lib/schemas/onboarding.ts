import { z } from 'zod';

export const onboardingStatusSchema = z.object({
  onboardingCompletedAt: z.iso.datetime().nullable(),
});
