/** Creates, edits, deletes and reorders the projects of a resume. */
import { ErrorCode } from 'shared';
import { prisma } from '../lib';
import { AppError } from '../utils/AppError';
import type {
  CreateProjectInput,
  ProjectInput,
  ReorderProjectsInput,
  UpdateProjectInput,
} from '../types/resume';
import { checkDates } from './resume-dates.service';
import { lockReadyResume } from './resume-lock.service';
import { checkOrder } from './resume-order.service';

/**
 * Adds a project after the resume's existing ones and returns its id; a
 * repeated idempotency key returns the project it first created. Throws a 404
 * when the resume is not the user's or is not `READY`.
 */
export async function createProject({
  resumeId,
  userId,
  name,
  idempotencyKey,
}: CreateProjectInput) {
  return prisma.$transaction(async (tx) => {
    // The lock also stops two creates from both missing the key or sharing a position.
    await lockReadyResume({ tx, resumeId, userId });

    const existing = await tx.project.findUnique({
      where: { resumeId_idempotencyKey: { resumeId, idempotencyKey } },
      select: { id: true },
    });
    if (existing) return existing;

    const { _max } = await tx.project.aggregate({
      where: { resumeId },
      _max: { position: true },
    });

    return tx.project.create({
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
 * 404 when the resume is not the user's or not `READY`, or the project is not
 * in it, and a 400 when the dates break a date rule.
 */
export async function updateProject({
  resumeId,
  projectId,
  userId,
  startDate,
  endDate,
  ...fields
}: UpdateProjectInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const project = await tx.project.findFirst({
      where: { id: projectId, resumeId },
      select: { startDate: true, endDate: true },
    });

    if (!project) {
      throw new AppError('Project not found', ErrorCode.NOT_FOUND, 404);
    }

    const dates = checkDates({ startDate, endDate, stored: project });

    // Prisma skips an `undefined` field and clears a `null` one, dates included.
    await tx.project.update({
      where: { id: projectId },
      data: { ...fields, ...dates },
    });
  });
}

/**
 * Deletes a project and leaves the others' positions as they are. Throws a 404
 * when the resume is not the user's or is not `READY`, or the project is not
 * in it.
 */
export async function deleteProject({
  resumeId,
  projectId,
  userId,
}: ProjectInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const { count } = await tx.project.deleteMany({
      where: { id: projectId, resumeId },
    });

    if (count === 0) {
      throw new AppError('Project not found', ErrorCode.NOT_FOUND, 404);
    }
  });
}

/**
 * Sets each project's position to its place in `ids`. Throws a 404 when the
 * resume is not the user's or not `READY`, and a 409 when the unique ids are not
 * exactly its projects.
 */
export async function reorderProjects({
  resumeId,
  userId,
  ids,
}: ReorderProjectsInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const projects = await tx.project.findMany({
      where: { resumeId },
      select: { id: true },
    });

    const orderedIds = checkOrder({
      ids,
      rows: projects,
      message: 'Your projects changed. Try again.',
    });

    for (const [position, projectId] of orderedIds.entries()) {
      await tx.project.update({
        where: { id: projectId },
        data: { position },
      });
    }
  });
}
