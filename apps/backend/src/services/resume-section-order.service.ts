import { prisma } from '../lib';
import type { UpdateSectionOrderInput } from '../types/resume';
import { lockReadyResume } from './resume-lock.service';

/**
 * Saves the order of a resume's sections as sent. Throws a 404 when the resume
 * is not the user's or is not `READY`.
 */
export async function updateSectionOrder({
  resumeId,
  userId,
  sectionOrder,
}: UpdateSectionOrderInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    await tx.resume.update({
      where: { id: resumeId },
      data: { sectionOrder },
    });
  });
}
