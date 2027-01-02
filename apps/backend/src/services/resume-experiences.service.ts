/** Changes to the experiences of a user's resume. */
import { ErrorCode } from 'shared';
import { prisma } from '../lib';
import type {
  CreateExperienceInput,
  ExperienceInput,
  ReorderExperiencesInput,
  UpdateExperienceInput,
} from '../types/resume';
import { AppError } from '../utils/AppError';
import { checkDates } from './resume-dates.service';
import { lockReadyResume } from './resume-lock.service';
import { checkOrder } from './resume-order.service';

/**
 * Adds an experience after the resume's existing ones and returns its id; a
 * repeated idempotency key returns the experience it first created. Throws a
 * 404 when the resume is not the user's or not `READY`.
 */
export async function createExperience({
  resumeId,
  userId,
  jobTitle,
  idempotencyKey,
}: CreateExperienceInput) {
  return prisma.$transaction(async (tx) => {
    // The lock also stops two creates from both missing the key or sharing a position.
    await lockReadyResume({ tx, resumeId, userId });

    const existing = await tx.experience.findUnique({
      where: { resumeId_idempotencyKey: { resumeId, idempotencyKey } },
      select: { id: true },
    });
    if (existing) return existing;

    const { _max } = await tx.experience.aggregate({
      where: { resumeId },
      _max: { position: true },
    });

    return tx.experience.create({
      data: {
        resumeId,
        jobTitle,
        position: (_max.position ?? -1) + 1,
        idempotencyKey,
      },
      select: { id: true },
    });
  });
}

/**
 * Changes the fields that were sent and clears those sent as `null`. Throws a
 * 404 when the resume is not the user's or not `READY`, or the experience is
 * not in it, and a 400 when the dates break a date rule.
 */
export async function updateExperience({
  resumeId,
  experienceId,
  userId,
  startDate,
  endDate,
  ...fields
}: UpdateExperienceInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const experience = await tx.experience.findFirst({
      where: { id: experienceId, resumeId },
      select: { startDate: true, endDate: true },
    });

    if (!experience) {
      throw new AppError('Experience not found', ErrorCode.NOT_FOUND, 404);
    }

    const dates = checkDates({ startDate, endDate, stored: experience });

    // Prisma skips an `undefined` field and clears a `null` one, dates included.
    await tx.experience.update({
      where: { id: experienceId },
      data: { ...fields, ...dates },
    });
  });
}

/**
 * Deletes an experience and leaves the others' positions as they are. Throws a
 * 404 when the resume is not the user's or is not `READY`, or the experience is
 * not in it.
 */
export async function deleteExperience({
  resumeId,
  experienceId,
  userId,
}: ExperienceInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const { count } = await tx.experience.deleteMany({
      where: { id: experienceId, resumeId },
    });

    if (count === 0) {
      throw new AppError('Experience not found', ErrorCode.NOT_FOUND, 404);
    }
  });
}

/**
 * Sets each experience's position to its place in `ids`. Throws a 404 when the
 * resume is not the user's or not `READY`, and a 409 when the unique ids are not
 * exactly its experiences.
 */
export async function reorderExperiences({
  resumeId,
  userId,
  ids,
}: ReorderExperiencesInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const experiences = await tx.experience.findMany({
      where: { resumeId },
      select: { id: true },
    });

    const orderedIds = checkOrder({
      ids,
      rows: experiences,
      message: 'Your experiences changed. Try again.',
    });

    for (const [position, experienceId] of orderedIds.entries()) {
      await tx.experience.update({
        where: { id: experienceId },
        data: { position },
      });
    }
  });
}
