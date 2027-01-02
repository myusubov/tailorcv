/** HTTP handlers for a resume's educations. */
import type { NextFunction, Request, Response } from 'express';
import type {
  CreateEducationRequestBody,
  ReorderEducationsRequestBody,
  UpdateEducationRequestBody,
  WithIdempotencyKey,
} from 'shared';
import { successResponse } from '../utils/response';
import type { ClerkLocals } from '../types/locals';
import {
  createEducation,
  deleteEducation,
  reorderEducations,
  updateEducation,
} from '../services/resume-educations.service';

/** Adds an education to the user's resume and answers 201. */
export const createEducationController = async (
  req: Request<
    Request['params'],
    unknown,
    WithIdempotencyKey<CreateEducationRequestBody>
  >,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const education = await createEducation({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return successResponse(res, education, 201);
  } catch (err) {
    next(err);
  }
};

/** Changes one education and answers 204. */
export const updateEducationController = async (
  req: Request<Request['params'], unknown, UpdateEducationRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, educationId } = req.params;
    await updateEducation({
      ...req.body,
      resumeId,
      educationId,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Deletes one education and answers 204. */
export const deleteEducationController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, educationId } = req.params;
    await deleteEducation({ resumeId, educationId, userId: clerkUserId });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Saves the new order of the resume's educations and answers 204. */
export const reorderEducationsController = async (
  req: Request<Request['params'], unknown, ReorderEducationsRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    await reorderEducations({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
