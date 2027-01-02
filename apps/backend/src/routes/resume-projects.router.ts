import { Router } from 'express';
import { reorderProjectsSchema, updateProjectSchema } from 'shared';
import { requireClerkAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createProjectController,
  deleteProjectController,
  reorderProjectsController,
  updateProjectController,
} from '../controllers/resume-projects.controller';
import {
  createProjectRequestBodySchema,
  projectParamsSchema,
  resumeIdParamsSchema,
} from '../schemas/resume.schema';

/** Routes of a resume's projects, mounted at `/:id/projects`. */
// `mergeParams` keeps the parent's `:id` readable here.
export const resumeProjectsRouter = Router({ mergeParams: true });

resumeProjectsRouter.post(
  '/',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(createProjectRequestBodySchema),
  createProjectController,
);

resumeProjectsRouter.put(
  '/order',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(reorderProjectsSchema),
  reorderProjectsController,
);

resumeProjectsRouter.patch(
  '/:projectId',
  requireClerkAuth,
  validateParams(projectParamsSchema),
  validateBody(updateProjectSchema),
  updateProjectController,
);

resumeProjectsRouter.delete(
  '/:projectId',
  requireClerkAuth,
  validateParams(projectParamsSchema),
  deleteProjectController,
);
