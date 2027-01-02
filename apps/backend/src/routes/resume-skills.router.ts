import { Router } from 'express';
import { reorderSkillGroupsSchema, updateSkillGroupSchema } from 'shared';
import { requireClerkAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createSkillGroupController,
  deleteSkillGroupController,
  reorderSkillGroupsController,
  updateSkillGroupController,
} from '../controllers/resume-skills.controller';
import {
  createSkillGroupRequestBodySchema,
  resumeIdParamsSchema,
  skillGroupParamsSchema,
} from '../schemas/resume.schema';

/** Routes of a resume's skill groups, mounted at `/:id/skills`. */
// `mergeParams` keeps the parent's `:id` readable here.
export const resumeSkillsRouter = Router({ mergeParams: true });

resumeSkillsRouter.post(
  '/',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(createSkillGroupRequestBodySchema),
  createSkillGroupController,
);

resumeSkillsRouter.put(
  '/order',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(reorderSkillGroupsSchema),
  reorderSkillGroupsController,
);

resumeSkillsRouter.patch(
  '/:skillGroupId',
  requireClerkAuth,
  validateParams(skillGroupParamsSchema),
  validateBody(updateSkillGroupSchema),
  updateSkillGroupController,
);

resumeSkillsRouter.delete(
  '/:skillGroupId',
  requireClerkAuth,
  validateParams(skillGroupParamsSchema),
  deleteSkillGroupController,
);
