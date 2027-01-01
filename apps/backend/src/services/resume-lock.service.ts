import { ErrorCode } from 'shared';
import type { Prisma } from '../../prisma/generated/client/client.js';
import { AppError } from '../utils/AppError';

/**
 * Locks the user's resume until the transaction ends and marks it as edited.
 * Call it first; a throw undoes the new date. Throws a 404 when the resume is
 * not the user's or is not `READY`.
 */
export async function lockReadyResume({
  tx,
  resumeId,
  userId,
}: {
  tx: Prisma.TransactionClient;
  resumeId: string;
  userId: string;
}) {
  const [resume] = await tx.resume.updateManyAndReturn({
    where: { id: resumeId, userId },
    data: { updatedAt: new Date() },
    select: { status: true },
  });

  if (!resume) {
    throw new AppError('Resume not found', ErrorCode.NOT_FOUND, 404);
  }

  if (resume.status !== 'READY') {
    throw new AppError('Resume is not ready', ErrorCode.NOT_FOUND, 404);
  }
}
