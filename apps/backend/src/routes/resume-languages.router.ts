import { Router } from 'express';
import { reorderLanguagesSchema, updateLanguageSchema } from 'shared';
import { requireClerkAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createLanguageController,
  deleteLanguageController,
  reorderLanguagesController,
  updateLanguageController,
} from '../controllers/resume-languages.controller';
import {
  createLanguageRequestBodySchema,
  languageParamsSchema,
  resumeIdParamsSchema,
} from '../schemas/resume.schema';

/** Routes of a resume's spoken languages, mounted at `/:id/languages`. */
// `mergeParams` keeps the parent's `:id` readable here.
export const resumeLanguagesRouter = Router({ mergeParams: true });

resumeLanguagesRouter.post(
  '/',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(createLanguageRequestBodySchema),
  createLanguageController,
);

resumeLanguagesRouter.put(
  '/order',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(reorderLanguagesSchema),
  reorderLanguagesController,
);

resumeLanguagesRouter.patch(
  '/:languageId',
  requireClerkAuth,
  validateParams(languageParamsSchema),
  validateBody(updateLanguageSchema),
  updateLanguageController,
);

resumeLanguagesRouter.delete(
  '/:languageId',
  requireClerkAuth,
  validateParams(languageParamsSchema),
  deleteLanguageController,
);
