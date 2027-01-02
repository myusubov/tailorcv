/** Creates, edits, deletes and reorders the skill groups of a `READY` resume. */
import { ErrorCode } from 'shared';
import { prisma } from '../lib';
import { AppError } from '../utils/AppError';
import { lockReadyResume } from './resume-lock.service';
import { checkOrder } from './resume-order.service';

import {
  CreateSkillGroupInput,
  DeleteSkillGroupInput,
  ReorderSkillGroupsInput,
  UpdateSkillsInput,
} from '../types/resume';

/**
 * Adds a skill group after the resume's existing ones and returns its id; a
 * repeated idempotency key returns the group it first created. Throws a 404
 * when the resume is not the user's or is not `READY`.
 */
export async function createSkillGroup({
  resumeId,
  skills,
  title,
  userId,
  idempotencyKey,
}: CreateSkillGroupInput) {
  return prisma.$transaction(async (tx) => {
    // The lock also stops two creates from both missing the key or sharing a position.
    await lockReadyResume({ tx, resumeId, userId });

    const existing = await tx.skillGroup.findUnique({
      where: { resumeId_idempotencyKey: { resumeId, idempotencyKey } },
      select: { id: true },
    });
    if (existing) return existing;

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
        idempotencyKey,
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

    const orderedIds = checkOrder({
      ids,
      rows: skillGroups,
      message: 'Your skill groups changed. Try again.',
    });

    for (const [position, skillGroupId] of orderedIds.entries()) {
      await tx.skillGroup.update({
        where: { id: skillGroupId },
        data: { position },
      });
    }
  });
}
