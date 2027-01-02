/** HTTP handlers for a resume's experiences. */
import type { NextFunction, Request, Response } from 'express';
import type {
  CreateExperienceRequestBody,
  ReorderExperiencesRequestBody,
  UpdateExperienceRequestBody,
  WithIdempotencyKey,
} from 'shared';
import { successResponse } from '../utils/response';
import type { ClerkLocals } from '../types/locals';
import {
  createExperience,
  deleteExperience,
  reorderExperiences,
  updateExperience,
} from '../services/resume-experiences.service';

/** Adds an experience to the user's resume and answers 201. */
export const createExperienceController = async (
  req: Request<
    Request['params'],
    unknown,
    WithIdempotencyKey<CreateExperienceRequestBody>
  >,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const experience = await createExperience({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return successResponse(res, experience, 201);
  } catch (err) {
    next(err);
  }
};

/** Changes one experience and answers 204. */
export const updateExperienceController = async (
  req: Request<Request['params'], unknown, UpdateExperienceRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, experienceId } = req.params;
    await updateExperience({
      ...req.body,
      resumeId,
      experienceId,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Deletes one experience and answers 204. */
export const deleteExperienceController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, experienceId } = req.params;
    await deleteExperience({ resumeId, experienceId, userId: clerkUserId });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Saves the new order of the resume's experiences and answers 204. */
export const reorderExperiencesController = async (
  req: Request<Request['params'], unknown, ReorderExperiencesRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    await reorderExperiences({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
