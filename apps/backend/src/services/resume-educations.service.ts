/** Changes to the educations of a user's resume. */
import { ErrorCode } from 'shared';
import { prisma } from '../lib';
import type {
  CreateEducationInput,
  EducationInput,
  ReorderEducationsInput,
  UpdateEducationInput,
} from '../types/resume';
import { AppError } from '../utils/AppError';
import { checkDates } from './resume-dates.service';
import { lockReadyResume } from './resume-lock.service';
import { checkOrder } from './resume-order.service';

/**
 * Adds an education after the resume's existing ones and returns its id; a
 * repeated idempotency key returns the education it first created. Throws a
 * 404 when the resume is not the user's or not `READY`.
 */
export async function createEducation({
  resumeId,
  userId,
  school,
  idempotencyKey,
}: CreateEducationInput) {
  return prisma.$transaction(async (tx) => {
    // The lock also stops two creates from both missing the key or sharing a position.
    await lockReadyResume({ tx, resumeId, userId });

    const existing = await tx.education.findUnique({
      where: { resumeId_idempotencyKey: { resumeId, idempotencyKey } },
      select: { id: true },
    });
    if (existing) return existing;

    const { _max } = await tx.education.aggregate({
      where: { resumeId },
      _max: { position: true },
    });

    return tx.education.create({
      data: {
        resumeId,
        school,
        position: (_max.position ?? -1) + 1,
        idempotencyKey,
      },
      select: { id: true },
    });
  });
}

/**
 * Changes the fields that were sent and clears those sent as `null`. Throws a
 * 404 when the resume is not the user's or not `READY`, or the education is
 * not in it, and a 400 when the dates break a date rule.
 */
export async function updateEducation({
  resumeId,
  educationId,
  userId,
  startDate,
  endDate,
  ...fields
}: UpdateEducationInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const education = await tx.education.findFirst({
      where: { id: educationId, resumeId },
      select: { startDate: true, endDate: true },
    });

    if (!education) {
      throw new AppError('Education not found', ErrorCode.NOT_FOUND, 404);
    }

    // The end may be an expected graduation, or the only date given.
    const dates = checkDates({
      startDate,
      endDate,
      stored: education,
      allowsAnyEnd: true,
    });

    // Prisma skips an `undefined` field and clears a `null` one, dates included.
    await tx.education.update({
      where: { id: educationId },
      data: { ...fields, ...dates },
    });
  });
}

/**
 * Deletes an education and leaves the others' positions as they are. Throws a
 * 404 when the resume is not the user's or is not `READY`, or the education is
 * not in it.
 */
export async function deleteEducation({
  resumeId,
  educationId,
  userId,
}: EducationInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const { count } = await tx.education.deleteMany({
      where: { id: educationId, resumeId },
    });

    if (count === 0) {
      throw new AppError('Education not found', ErrorCode.NOT_FOUND, 404);
    }
  });
}

/**
 * Sets each education's position to its place in `ids`. Throws a 404 when the
 * resume is not the user's or not `READY`, and a 409 when the unique ids are not
 * exactly its educations.
 */
export async function reorderEducations({
  resumeId,
  userId,
  ids,
}: ReorderEducationsInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const educations = await tx.education.findMany({
      where: { resumeId },
      select: { id: true },
    });

    const orderedIds = checkOrder({
      ids,
      rows: educations,
      message: 'Your educations changed. Try again.',
    });

    for (const [position, educationId] of orderedIds.entries()) {
      await tx.education.update({
        where: { id: educationId },
        data: { position },
      });
    }
  });
}
