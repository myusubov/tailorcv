/** HTTP handlers for a resume's skill groups. */
import type { NextFunction, Request, Response } from 'express';
import type {
  CreateSkillGroupRequestBody,
  ReorderSkillGroupsRequestBody,
  UpdateSkillsRequestBody,
  WithIdempotencyKey,
} from 'shared';
import { successResponse } from '../utils/response';
import type { ClerkLocals } from '../types/locals';
import {
  createSkillGroup,
  deleteSkillGroup,
  reorderSkillGroups,
  updateSkillGroup,
} from '../services/resume-skills.service';

/**
 * Adds a skill group to the user's resume and answers 201 with its id. Answers
 * 404 for a resume that is not theirs or is not `READY`.
 */
export const createSkillGroupController = async (
  req: Request<
    Request['params'],
    unknown,
    WithIdempotencyKey<CreateSkillGroupRequestBody>
  >,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const skillGroup = await createSkillGroup({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return successResponse(res, skillGroup, 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Changes one skill group and answers 204. Answers 404 for a resume that is not
 * theirs or is not `READY`, or a group that is not in it.
 */
export const updateSkillGroupController = async (
  req: Request<Request['params'], unknown, UpdateSkillsRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, skillGroupId } = req.params;
    await updateSkillGroup({
      ...req.body,
      skillGroupId,
      resumeId,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/**
 * Deletes one skill group and answers 204. Answers 404 for a resume that is not
 * theirs or is not `READY`, or a group that is not in it.
 */
export const deleteSkillGroupController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, skillGroupId } = req.params;
    await deleteSkillGroup({
      resumeId,
      skillGroupId,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/**
 * Saves the new order of the resume's skill groups and answers 204. Answers 404
 * for a resume that is not theirs or is not `READY`, and 409 when the ids are not
 * exactly its groups.
 */
export const reorderSkillGroupsController = async (
  req: Request<Request['params'], unknown, ReorderSkillGroupsRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    await reorderSkillGroups({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
