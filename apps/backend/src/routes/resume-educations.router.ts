import { Router } from 'express';
import { reorderEducationsSchema, updateEducationSchema } from 'shared';
import { requireClerkAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createEducationController,
  deleteEducationController,
  reorderEducationsController,
  updateEducationController,
} from '../controllers/resume-educations.controller';
import {
  createEducationRequestBodySchema,
  educationParamsSchema,
  resumeIdParamsSchema,
} from '../schemas/resume.schema';

/** Routes of a resume's educations, mounted at `/:id/educations`. */
// `mergeParams` keeps the parent's `:id` readable here.
export const resumeEducationsRouter = Router({ mergeParams: true });

resumeEducationsRouter.post(
  '/',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(createEducationRequestBodySchema),
  createEducationController,
);

resumeEducationsRouter.put(
  '/order',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(reorderEducationsSchema),
  reorderEducationsController,
);

resumeEducationsRouter.patch(
  '/:educationId',
  requireClerkAuth,
  validateParams(educationParamsSchema),
  validateBody(updateEducationSchema),
  updateEducationController,
);

resumeEducationsRouter.delete(
  '/:educationId',
  requireClerkAuth,
  validateParams(educationParamsSchema),
  deleteEducationController,
);
