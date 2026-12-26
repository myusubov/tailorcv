import { Router } from 'express';
import { requireClerkAuth } from '../middleware/auth';
import { validateParams } from '../middleware/validate';
import {
  getResumeController,
  listResumesController,
  retryResumeController,
  streamResumeController,
} from '../controllers/resume.controller';
import { resumeIdParamsSchema } from '../schemas/resume.schema';

export const resumeRouter = Router();

resumeRouter.get('/', requireClerkAuth, listResumesController);

resumeRouter.get(
  '/:id',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  getResumeController,
);

resumeRouter.get(
  '/:id/stream',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  streamResumeController,
);

resumeRouter.post(
  '/:id/retry',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  retryResumeController,
);
