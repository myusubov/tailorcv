import { prisma } from '../lib';
import type { UpdateContactInput } from '../types/resume';
import { lockReadyResume } from './resume-lock.service';

/**
 * Saves the sent contact fields, creating the contact if the resume has none.
 * Throws a 404 when the resume is not the user's or is not `READY`.
 */
export async function updateContact({
  resumeId,
  userId,
  ...fields
}: UpdateContactInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    await tx.resume.update({
      where: { id: resumeId },
      data: {
        contact: {
          upsert: { create: fields, update: fields },
        },
      },
    });
  });
}
