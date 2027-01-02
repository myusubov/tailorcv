/** HTTP handlers for a resume's projects. */
import type { NextFunction, Request, Response } from 'express';
import type {
  CreateProjectRequestBody,
  ReorderProjectsRequestBody,
  UpdateProjectRequestBody,
  WithIdempotencyKey,
} from 'shared';
import { successResponse } from '../utils/response';
import type { ClerkLocals } from '../types/locals';
import {
  createProject,
  deleteProject,
  reorderProjects,
  updateProject,
} from '../services/resume-projects.service';

/** Adds a project to the user's resume and answers 201. */
export const createProjectController = async (
  req: Request<
    Request['params'],
    unknown,
    WithIdempotencyKey<CreateProjectRequestBody>
  >,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const project = await createProject({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return successResponse(res, project, 201);
  } catch (err) {
    next(err);
  }
};

/** Changes one project and answers 204. */
export const updateProjectController = async (
  req: Request<Request['params'], unknown, UpdateProjectRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, projectId } = req.params;
    await updateProject({
      ...req.body,
      resumeId,
      projectId,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Deletes one project and answers 204. */
export const deleteProjectController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, projectId } = req.params;
    await deleteProject({ resumeId, projectId, userId: clerkUserId });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Saves the new order of the resume's projects and answers 204. */
export const reorderProjectsController = async (
  req: Request<Request['params'], unknown, ReorderProjectsRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    await reorderProjects({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
