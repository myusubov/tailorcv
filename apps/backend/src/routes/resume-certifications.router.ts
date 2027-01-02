import { Router } from 'express';
import { reorderCertificationsSchema, updateCertificationSchema } from 'shared';
import { requireClerkAuth } from '../middleware/auth';
import { validateBody, validateParams } from '../middleware/validate';
import {
  createCertificationController,
  deleteCertificationController,
  reorderCertificationsController,
  updateCertificationController,
} from '../controllers/resume-certifications.controller';
import {
  certificationParamsSchema,
  createCertificationRequestBodySchema,
  resumeIdParamsSchema,
} from '../schemas/resume.schema';

/** Routes of a resume's certifications, mounted at `/:id/certifications`. */
// `mergeParams` keeps the parent's `:id` readable here.
export const resumeCertificationsRouter = Router({ mergeParams: true });

resumeCertificationsRouter.post(
  '/',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(createCertificationRequestBodySchema),
  createCertificationController,
);

resumeCertificationsRouter.put(
  '/order',
  requireClerkAuth,
  validateParams(resumeIdParamsSchema),
  validateBody(reorderCertificationsSchema),
  reorderCertificationsController,
);

resumeCertificationsRouter.patch(
  '/:certificationId',
  requireClerkAuth,
  validateParams(certificationParamsSchema),
  validateBody(updateCertificationSchema),
  updateCertificationController,
);

resumeCertificationsRouter.delete(
  '/:certificationId',
  requireClerkAuth,
  validateParams(certificationParamsSchema),
  deleteCertificationController,
);
