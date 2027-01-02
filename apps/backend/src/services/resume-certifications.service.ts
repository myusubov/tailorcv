/** Changes to the certifications of a user's resume. */
import { ErrorCode } from 'shared';
import { prisma } from '../lib';
import type {
  CertificationInput,
  CreateCertificationInput,
  ReorderCertificationsInput,
  UpdateCertificationInput,
} from '../types/resume';
import { AppError } from '../utils/AppError';
import { checkDates } from './resume-dates.service';
import { lockReadyResume } from './resume-lock.service';
import { checkOrder } from './resume-order.service';

/**
 * Adds a certification after the resume's existing ones and returns its id; a
 * repeated idempotency key returns the certification it first created. Throws a
 * 404 when the resume is not the user's or not `READY`.
 */
export async function createCertification({
  resumeId,
  userId,
  name,
  idempotencyKey,
}: CreateCertificationInput) {
  return prisma.$transaction(async (tx) => {
    // The lock also stops two creates from both missing the key or sharing a position.
    await lockReadyResume({ tx, resumeId, userId });

    const existing = await tx.certification.findUnique({
      where: { resumeId_idempotencyKey: { resumeId, idempotencyKey } },
      select: { id: true },
    });
    if (existing) return existing;

    const { _max } = await tx.certification.aggregate({
      where: { resumeId },
      _max: { position: true },
    });

    return tx.certification.create({
      data: {
        resumeId,
        name,
        position: (_max.position ?? -1) + 1,
        idempotencyKey,
      },
      select: { id: true },
    });
  });
}

/**
 * Changes the fields that were sent and clears those sent as `null`. Throws a
 * 404 when the resume is not the user's or not `READY`, or the certification is
 * not in it, and a 400 when the dates break a date rule.
 */
export async function updateCertification({
  resumeId,
  certificationId,
  userId,
  issueDate,
  expirationDate,
  ...fields
}: UpdateCertificationInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const certification = await tx.certification.findFirst({
      where: { id: certificationId, resumeId },
      select: { issueDate: true, expirationDate: true },
    });

    if (!certification) {
      throw new AppError('Certification not found', ErrorCode.NOT_FOUND, 404);
    }

    const dates = checkDates({
      startDate: issueDate,
      endDate: expirationDate,
      stored: {
        startDate: certification.issueDate,
        endDate: certification.expirationDate,
      },
      allowsAnyEnd: true,
      orderMessage: 'The expiry date cannot be before the issue date',
    });

    // Prisma skips an `undefined` field and clears a `null` one, dates included.
    await tx.certification.update({
      where: { id: certificationId },
      data: {
        ...fields,
        issueDate: dates.startDate,
        expirationDate: dates.endDate,
      },
    });
  });
}

/**
 * Deletes a certification and leaves the others' positions as they are. Throws
 * a 404 when the resume is not the user's or is not `READY`, or the
 * certification is not in it.
 */
export async function deleteCertification({
  resumeId,
  certificationId,
  userId,
}: CertificationInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const { count } = await tx.certification.deleteMany({
      where: { id: certificationId, resumeId },
    });

    if (count === 0) {
      throw new AppError('Certification not found', ErrorCode.NOT_FOUND, 404);
    }
  });
}

/**
 * Sets each certification's position to its place in `ids`. Throws a 404 when
 * the resume is not the user's or not `READY`, and a 409 when the unique ids are
 * not exactly its certifications.
 */
export async function reorderCertifications({
  resumeId,
  userId,
  ids,
}: ReorderCertificationsInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const certifications = await tx.certification.findMany({
      where: { resumeId },
      select: { id: true },
    });

    const orderedIds = checkOrder({
      ids,
      rows: certifications,
      message: 'Your certifications changed. Try again.',
    });

    for (const [position, certificationId] of orderedIds.entries()) {
      await tx.certification.update({
        where: { id: certificationId },
        data: { position },
      });
    }
  });
}
