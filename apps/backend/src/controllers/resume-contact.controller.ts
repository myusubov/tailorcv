/** HTTP handlers for a resume's contact. */
import type { NextFunction, Request, Response } from 'express';
import type { UpdateContactRequestBody } from 'shared';
import type { ClerkLocals } from '../types/locals';
import { updateContact } from '../services/resume-contact.service';

/** Saves the changed contact fields and answers 204. */
export const updateContactController = async (
  req: Request<Request['params'], unknown, UpdateContactRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    await updateContact({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
