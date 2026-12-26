import type { NextFunction, Request, Response } from 'express';
import { listAnalysesForUser } from '../services/analysis.service';
import type { ClerkLocals } from '../types/locals';
import { successResponse } from '../utils/response';

/** Returns the signed-in user's analyzed repositories, or an empty list. */
export const listAnalysesController = async (
  _req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const analyses = await listAnalysesForUser({ userId: clerkUserId });

    return successResponse(res, analyses, 200);
  } catch (err) {
    next(err);
  }
};
