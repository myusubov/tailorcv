import { z } from 'zod';

export const resumeIdParamsSchema = z.object({
  // Not z.uuid(): a malformed id must give 404 like any unknown resume, not 400.
  id: z.string(),
});
