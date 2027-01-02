import { Router } from 'express';
import { reorderExperiencesSchema, updateExperienceSchema } from 'shared';
import { requireClerkAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createExperienceController,
  deleteExperienceController,
  reorderExperiencesController,
  updateExperienceController,
} from '../controllers/resume-experiences.controller';
import {
  createExperienceRequestBodySchema,
  experienceParamsSchema,
  resumeIdParamsSchema,
} from '../schemas/resume.schema';

/** Routes of a resume's experiences, mounted at `/:id/experiences`. */
// `mergeParams` keeps the parent's `:id` readable here.
export const resumeExperiencesRouter = Router({ mergeParams: true });

resumeExperiencesRouter.post(
  '/',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(createExperienceRequestBodySchema),
  createExperienceController,
);

resumeExperiencesRouter.put(
  '/order',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(reorderExperiencesSchema),
  reorderExperiencesController,
);

resumeExperiencesRouter.patch(
  '/:experienceId',
  requireClerkAuth,
  validateParams(experienceParamsSchema),
  validateBody(updateExperienceSchema),
  updateExperienceController,
);

resumeExperiencesRouter.delete(
  '/:experienceId',
  requireClerkAuth,
  validateParams(experienceParamsSchema),
  deleteExperienceController,
);
