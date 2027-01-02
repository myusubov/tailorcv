import { Router } from 'express';
import {
  patchResumeRequestBodySchema,
  updateContactSchema,
  updateSectionOrderSchema,
} from 'shared';
import { requireClerkAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  deleteResumeController,
  duplicateResumeController,
  getResumeController,
  listResumesController,
  retryResumeController,
  streamResumeController,
  updateResumeController,
} from '../controllers/resume.controller';
import { updateContactController } from '../controllers/resume-contact.controller';
import { updateSectionOrderController } from '../controllers/resume-section-order.controller';
import {
  duplicateResumeRequestBodySchema,
  resumeIdParamsSchema,
} from '../schemas/resume.schema';
import { resumeCertificationsRouter } from './resume-certifications.router';
import { resumeEducationsRouter } from './resume-educations.router';
import { resumeExperiencesRouter } from './resume-experiences.router';
import { resumeLanguagesRouter } from './resume-languages.router';
import { resumeProjectsRouter } from './resume-projects.router';
import { resumeSkillsRouter } from './resume-skills.router';

export const resumeRouter = Router();

resumeRouter.get('/', requireClerkAuth, listResumesController);

resumeRouter.get(
  '/:id',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  getResumeController,
);

resumeRouter.patch(
  '/:id',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(patchResumeRequestBodySchema),
  updateResumeController,
);

resumeRouter.patch(
  '/:id/contact',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(updateContactSchema),
  updateContactController,
);

resumeRouter.put(
  '/:id/section-order',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(updateSectionOrderSchema),
  updateSectionOrderController,
);

resumeRouter.use('/:id/skills', resumeSkillsRouter);
resumeRouter.use('/:id/projects', resumeProjectsRouter);
resumeRouter.use('/:id/languages', resumeLanguagesRouter);
resumeRouter.use('/:id/experiences', resumeExperiencesRouter);
resumeRouter.use('/:id/educations', resumeEducationsRouter);
resumeRouter.use('/:id/certifications', resumeCertificationsRouter);

resumeRouter.delete(
  '/:id',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  deleteResumeController,
);

resumeRouter.get(
  '/:id/stream',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  streamResumeController,
);

resumeRouter.post(
  '/:id/duplicate',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(duplicateResumeRequestBodySchema),
  duplicateResumeController,
);

resumeRouter.post(
  '/:id/retry',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  retryResumeController,
);
