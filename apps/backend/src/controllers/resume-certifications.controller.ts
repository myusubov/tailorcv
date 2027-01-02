/** HTTP handlers for a resume's certifications. */
import type { NextFunction, Request, Response } from 'express';
import type {
  CreateCertificationRequestBody,
  ReorderCertificationsRequestBody,
  UpdateCertificationRequestBody,
  WithIdempotencyKey,
} from 'shared';
import { successResponse } from '../utils/response';
import type { ClerkLocals } from '../types/locals';
import {
  createCertification,
  deleteCertification,
  reorderCertifications,
  updateCertification,
} from '../services/resume-certifications.service';

/** Adds a certification to the user's resume and answers 201. */
export const createCertificationController = async (
  req: Request<
    Request['params'],
    unknown,
    WithIdempotencyKey<CreateCertificationRequestBody>
  >,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const certification = await createCertification({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return successResponse(res, certification, 201);
  } catch (err) {
    next(err);
  }
};

/** Changes one certification and answers 204. */
export const updateCertificationController = async (
  req: Request<Request['params'], unknown, UpdateCertificationRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, certificationId } = req.params;
    await updateCertification({
      ...req.body,
      resumeId,
      certificationId,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Deletes one certification and answers 204. */
export const deleteCertificationController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, certificationId } = req.params;
    await deleteCertification({
      resumeId,
      certificationId,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Saves the new order of the resume's certifications and answers 204. */
export const reorderCertificationsController = async (
  req: Request<Request['params'], unknown, ReorderCertificationsRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    await reorderCertifications({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
