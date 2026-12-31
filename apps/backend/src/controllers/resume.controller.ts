import type { QueueEventsListener } from 'bullmq';
import type { NextFunction, Request, Response } from 'express';
import {
  ErrorCode,
  type DuplicateResumeRequestBody,
  type PatchResumeRequestBody,
} from 'shared';
import { successResponse } from '../utils/response';
import { AppError } from '../utils/AppError';
import type { ClerkLocals } from '../types/locals';
import type { ResumeStreamMessage } from '../types/resume';
import {
  deleteResume,
  duplicateResume,
  getResumeForUser,
  getResumeIdForUser,
  getResumeStatusForUser,
  listResumesForUser,
  updateResume,
} from '../services/resume.service';
import {
  getResumeGenerationProgress,
  retryResumeGeneration,
} from '../services/resume-generation.service';
import { logger } from '../lib/logger';
import { resumeGenerationQueueEvents } from '../lib/resume-queue-events';
import { openSseStream, sendSseMessage } from '../utils/sse';

/** Returns all resumes of the signed-in user, or an empty list. */
export const listResumesController = async (
  _req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const resumes = await listResumesForUser({ userId: clerkUserId });

    return successResponse(res, resumes, 200);
  } catch (err) {
    next(err);
  }
};

export const getResumeController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const resume = await getResumeForUser({
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    if (!resume) {
      throw new AppError('Resume not found', ErrorCode.NOT_FOUND, 404);
    }
    return successResponse(res, resume, 200);
  } catch (err) {
    next(err);
  }
};

/**
 * Updates the user's resume and returns it. Answers 404 for a resume that is not
 * theirs, or for a content change to one that is not `READY`.
 */
export const updateResumeController = async (
  req: Request<Request['params'], unknown, PatchResumeRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const resumes = await updateResume({
      ...req.body,
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    if (resumes.length === 0) {
      // The update cannot say why it matched nothing, so look the resume up.
      const resume = await getResumeStatusForUser({
        resumeId: req.params.id,
        userId: clerkUserId,
      });
      throw new AppError(
        resume ? 'Resume is not ready' : 'Resume not found',
        ErrorCode.NOT_FOUND,
        404,
      );
    }
    return successResponse(res, resumes[0], 200);
  } catch (err) {
    next(err);
  }
};

/** Deletes the user's resume and answers 204. Answers 404 for a resume that is not theirs. */
export const deleteResumeController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const isDeleted = await deleteResume({
      resumeId: req.params.id,
      userId: clerkUserId,
    });
    if (!isDeleted) {
      throw new AppError('Resume not found', ErrorCode.NOT_FOUND, 404);
    }
    return res.status(204).end();
  } catch (err) {
    next(err);
  }
};

/** Copies the user's `READY` resume and answers 201 with the copy, or 404 if there is none. */
export const duplicateResumeController = async (
  req: Request<Request['params'], unknown, DuplicateResumeRequestBody>,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const resume = await duplicateResume({
      resumeId: req.params.id,
      userId: clerkUserId,
      idempotencyKey: req.body.idempotencyKey,
    });
    if (!resume) {
      throw new AppError('Resume not found', ErrorCode.NOT_FOUND, 404);
    }
    return successResponse(res, resume, 201);
  } catch (err) {
    next(err);
  }
};

/**
 * Restarts generation for the user's resume and returns its id. Answers 404 for
 * a resume that is not theirs, 409 when it cannot be retried and 503 when the
 * retry could not be queued.
 */
export const retryResumeController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;
    const retry = await retryResumeGeneration({
      resumeId: req.params.id,
      userId: clerkUserId,
    });

    return successResponse(res, retry, 200);
  } catch (err) {
    next(err);
  }
};

/**
 * Streams the resume's current status and stage as server-sent events, then
 * each progress update and the final status once the job completes. The stream
 * stays open until the page closes it, or until a status read fails. Answers
 * 404 for a resume that is not theirs.
 */
export const streamResumeController = async (
  req: Request,
  res: Response<unknown, ClerkLocals>,
  next: NextFunction,
) => {
  try {
    const { clerkUserId } = res.locals;

    let finished = false;
    let sentProgress = false;

    const input = { resumeId: req.params.id, userId: clerkUserId };

    const resume = await getResumeIdForUser(input);

    if (!resume) {
      throw new AppError('Resume not found', ErrorCode.NOT_FOUND, 404);
    }

    // A page that left during that read has already had its 'close' event.
    if (res.destroyed) return;

    openSseStream(res);

    const onProgress: QueueEventsListener['progress'] = ({ jobId, data }) => {
      if (jobId !== resume.id) return;
      sentProgress = true;
      sendSseMessage({ res, message: data });
    };

    const onCompleted: QueueEventsListener['completed'] = async ({ jobId }) => {
      if (jobId !== resume.id) return;
      try {
        const resumeStatus = await getResumeStatusForUser(input);
        const message = {
          status: resumeStatus?.status,
          stage: null,
          reusedAnalysis: null,
        } satisfies ResumeStreamMessage;
        sendSseMessage({ res, message });
        finished = true;
      } catch (error) {
        logger.error(
          { err: error, resumeId: resume.id },
          'Failed to read resume status for stream',
        );
        finished = true;
        res.end();
      }
    };

    resumeGenerationQueueEvents.on('progress', onProgress);
    resumeGenerationQueueEvents.on('completed', onCompleted);

    res.on('close', () => {
      resumeGenerationQueueEvents.off('progress', onProgress);
      resumeGenerationQueueEvents.off('completed', onCompleted);
    });

    const [resumeStatus, resumeProgress] = await Promise.allSettled([
      getResumeStatusForUser(input),
      getResumeGenerationProgress(input),
    ]);

    // onCompleted or onProgress may have sent newer data while these reads were
    // pending, and this snapshot would arrive after it.
    if (finished || sentProgress) return;

    if (resumeStatus.status === 'rejected') {
      logger.error(
        { err: resumeStatus.reason, resumeId: resume.id },
        'Failed to read resume status for stream',
      );
      res.end();
      return;
    }

    if (resumeProgress.status === 'rejected') {
      logger.warn(
        { err: resumeProgress.reason, resumeId: resume.id },
        'Failed to read resume stage for stream',
      );
    }

    const progress =
      resumeProgress.status === 'fulfilled' ? resumeProgress.value : null;
    const message = {
      status: resumeStatus.value?.status,
      stage: progress?.stage ?? null,
      reusedAnalysis: progress?.reusedAnalysis ?? null,
    } satisfies ResumeStreamMessage;
    sendSseMessage({ res, message });
  } catch (err) {
    next(err);
  }
};
