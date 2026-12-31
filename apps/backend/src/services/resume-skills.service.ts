/** Creates, edits, deletes and reorders the skill groups of a `READY` resume. */
import { ErrorCode } from 'shared';
import { Prisma } from '../../prisma/generated/client/client.js';
import { prisma } from '../lib';
import { AppError } from '../utils/AppError';

import {
  CreateSkillGroupInput,
  DeleteSkillGroupInput,
  ReorderSkillGroupsInput,
  UpdateSkillsInput,
} from '../types/resume';

// Call it first in a transaction: the update locks the resume row until the
// transaction ends, and a throw undoes the new date.
async function lockReadyResume({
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

/**
 * Adds a skill group after the resume's existing ones and returns its id.
 * Throws a 404 when the resume is not the user's or is not `READY`.
 */
export async function createSkillGroup({
  resumeId,
  skills,
  title,
  userId,
}: CreateSkillGroupInput) {
  return prisma.$transaction(async (tx) => {
    // The lock also stops two creates from reading the same highest position.
    await lockReadyResume({ tx, resumeId, userId });

    const { _max } = await tx.skillGroup.aggregate({
      where: { resumeId },
      _max: { position: true },
    });

    return tx.skillGroup.create({
      data: {
        resumeId,
        title,
        skills,
        position: (_max.position ?? -1) + 1,
      },
      select: { id: true },
    });
  });
}

/**
 * Changes a skill group's title and skills. Throws a 404 when the resume is not
 * the user's or is not `READY`, or the group is not in it.
 */
export async function updateSkillGroup({
  resumeId,
  skillGroupId,
  userId,
  title,
  skills,
}: UpdateSkillsInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const { count } = await tx.skillGroup.updateMany({
      where: { id: skillGroupId, resumeId },
      data: { title, skills },
    });

    if (count === 0) {
      throw new AppError('Skill group not found', ErrorCode.NOT_FOUND, 404);
    }
  });
}

/**
 * Deletes a skill group and leaves the others' positions as they are. Throws a
 * 404 when the resume is not the user's or is not `READY`, or the group is not
 * in it.
 */
export async function deleteSkillGroup({
  resumeId,
  skillGroupId,
  userId,
}: DeleteSkillGroupInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const { count } = await tx.skillGroup.deleteMany({
      where: { id: skillGroupId, resumeId },
    });

    if (count === 0) {
      throw new AppError('Skill group not found', ErrorCode.NOT_FOUND, 404);
    }
  });
}

/**
 * Sets each skill group's position to its place in `ids`. Throws a 404 when the
 * resume is not the user's or not `READY`, and a 409 when the unique ids are not
 * exactly its groups.
 */
export async function reorderSkillGroups({
  resumeId,
  userId,
  ids,
}: ReorderSkillGroupsInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const skillGroups = await tx.skillGroup.findMany({
      where: { resumeId },
      select: { id: true },
    });

    const uniqueIds = new Set(ids);

    // Equal sizes with every group listed means `ids` holds no unknown id either.
    if (
      uniqueIds.size !== skillGroups.length ||
      !skillGroups.every(({ id }) => uniqueIds.has(id))
    ) {
      throw new AppError(
        'Your skill groups changed. Try again.',
        ErrorCode.BAD_REQUEST,
        409,
      );
    }

    for (const [position, skillGroupId] of [...uniqueIds].entries()) {
      await tx.skillGroup.update({
        where: { id: skillGroupId },
        data: { position },
      });
    }
  });
}
