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
const isFutureMonth = (month: string) =>
  month > new Date(Date.now() + 14 * 60 * 60 * 1000).toISOString().slice(0, 7);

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

    if (startDate !== undefined && endDate !== undefined) {
      if (startDate && isFutureMonth(startDate)) {
        throw new AppError(
          'The start date cannot be in the future',
          ErrorCode.BAD_REQUEST,
          400,
        );
      }

      if (endDate && isFutureMonth(endDate)) {
        throw new AppError(
          'The end date cannot be in the future',
          ErrorCode.BAD_REQUEST,
          400,
        );
      }

      if (startDate === null && endDate) {
        throw new AppError(
          'Add a start date before an end date',
          ErrorCode.BAD_REQUEST,
          400,
        );
      }

      if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
        throw new AppError(
          'The end date cannot be before the start date',
          ErrorCode.BAD_REQUEST,
          400,
        );
      }
    }

    if (startDate !== undefined && endDate === undefined) {
      if (typeof startDate === 'string') {
        const start = new Date(startDate);

        if (isFutureMonth(startDate)) {
          throw new AppError(
            'The start date cannot be in the future',
            ErrorCode.BAD_REQUEST,
            400,
          );
        }

        if (project.endDate && start > project.endDate) {
          throw new AppError(
            'The start date cannot be after the end date',
            ErrorCode.BAD_REQUEST,
            400,
          );
        }
      }

      if (startDate === null && project.endDate) {
        throw new AppError(
          'Clear the end date before the start date',
          ErrorCode.BAD_REQUEST,
          400,
        );
      }
    }

    if (endDate !== undefined && startDate === undefined) {
      if (typeof endDate === 'string') {
        const end = new Date(endDate);

        if (isFutureMonth(endDate)) {
          throw new AppError(
            'The end date cannot be in the future',
            ErrorCode.BAD_REQUEST,
            400,
          );
        }

        if (!project.startDate) {
          throw new AppError(
            'Add a start date before an end date',
            ErrorCode.BAD_REQUEST,
            400,
          );
        }

        if (end < project.startDate) {
          throw new AppError(
            'The end date cannot be before the start date',
            ErrorCode.BAD_REQUEST,
            400,
          );
        }
      }
    }

    // Prisma skips an `undefined` field and clears a `null` one, dates included.
    await tx.project.update({
      where: { id: projectId },
      data: {
        ...fields,
        startDate: startDate ? new Date(startDate) : startDate,
        endDate: endDate ? new Date(endDate) : endDate,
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
