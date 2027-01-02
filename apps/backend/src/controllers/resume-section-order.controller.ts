/** HTTP handlers for the order of a resume's sections. */
import type { NextFunction, Request, Response } from 'express';
import type { UpdateSectionOrderRequestBody } from 'shared';
import type { ClerkLocals } from '../types/locals';
import { updateSectionOrder } from '../services/resume-section-order.service';

/** Saves the new order of the resume's sections and answers 204. */
export const updateSectionOrderController = async (
  req: Request<Request['params'], unknown, UpdateSectionOrderRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    await updateSectionOrder({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};
