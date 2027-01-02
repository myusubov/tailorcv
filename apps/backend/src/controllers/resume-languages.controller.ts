/** HTTP handlers for a resume's spoken languages. */
import type { NextFunction, Request, Response } from 'express';
import type {
  CreateLanguageRequestBody,
  ReorderLanguagesRequestBody,
  UpdateLanguageRequestBody,
  WithIdempotencyKey,
} from 'shared';
import { successResponse } from '../utils/response';
import type { ClerkLocals } from '../types/locals';
import {
  createLanguage,
  deleteLanguage,
  reorderLanguages,
  updateLanguage,
} from '../services/resume-languages.service';

/** Adds a language to the user's resume and answers 201. */
export const createLanguageController = async (
  req: Request<
    Request['params'],
    unknown,
    WithIdempotencyKey<CreateLanguageRequestBody>
  >,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const language = await createLanguage({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return successResponse(res, language, 201);
  } catch (err) {
    next(err);
  }
};

/** Changes one language and answers 204. */
export const updateLanguageController = async (
  req: Request<Request['params'], unknown, UpdateLanguageRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, languageId } = req.params;
    await updateLanguage({
      ...req.body,
      resumeId,
      languageId,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Deletes one language and answers 204. */
export const deleteLanguageController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const { id: resumeId, languageId } = req.params;
    await deleteLanguage({ resumeId, languageId, userId: clerkUserId });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Saves the new order of the resume's languages and answers 204. */
export const reorderLanguagesController = async (
  req: Request<Request['params'], unknown, ReorderLanguagesRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    await reorderLanguages({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
