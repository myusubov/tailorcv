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
import { lockReadyResume } from './resume-lock.service';
import { checkOrder } from './resume-order.service';

// A month begins first at UTC+14, so nobody's current month counts as future.
const isFutureMonth = (month: Date) =>
  month.getTime() > Date.now() + 14 * 60 * 60 * 1000;

/**
 * Adds a project after the resume's existing ones and returns its id. Throws a
 * 404 when the resume is not the user's or is not `READY`.
 */
export async function createProject({
  resumeId,
  userId,
  name,
}: CreateProjectInput) {
  return prisma.$transaction(async (tx) => {
    // The lock also stops two creates from reading the same highest position.
    await lockReadyResume({ tx, resumeId, userId });

    const { _max } = await tx.project.aggregate({
      where: { resumeId },
      _max: { position: true },
    });

    return tx.project.create({
      data: { resumeId, name, position: (_max.position ?? -1) + 1 },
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
      select: { id: true, startDate: true, endDate: true },
    });

    if (!project) {
      throw new AppError('Project not found', ErrorCode.NOT_FOUND, 404);
    }

    const sentStartDate = startDate && new Date(startDate);
    const sentEndDate = endDate && new Date(endDate);

    // Not `??`: a `null` clears the date, so only a left-out one is kept.
    const nextStartDate =
      sentStartDate === undefined ? project.startDate : sentStartDate;
    const nextEndDate =
      sentEndDate === undefined ? project.endDate : sentEndDate;

    if (
      (nextStartDate && isFutureMonth(nextStartDate)) ||
      (nextEndDate && isFutureMonth(nextEndDate))
    ) {
      throw new AppError(
        'A date cannot be in the future',
        ErrorCode.BAD_REQUEST,
        400,
      );
    }

    if (nextEndDate && !nextStartDate) {
      throw new AppError(
        'An end date needs a start date',
        ErrorCode.BAD_REQUEST,
        400,
      );
    }

    // Both must exist: `<` reads a `null` date as 0.
    if (nextStartDate && nextEndDate && nextEndDate < nextStartDate) {
      throw new AppError(
        'The end date cannot be before the start date',
        ErrorCode.BAD_REQUEST,
        400,
      );
    }

    // Prisma skips an `undefined` field and clears a `null` one, dates included.
    await tx.project.update({
      where: { id: projectId },
      data: {
        ...fields,
        startDate: sentStartDate,
        endDate: sentEndDate,
      },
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
