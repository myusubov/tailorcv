/** Creates, edits, deletes and reorders the spoken languages of a resume. */
import { ErrorCode } from 'shared';
import { prisma } from '../lib';
import { AppError } from '../utils/AppError';
import type {
  CreateLanguageInput,
  LanguageInput,
  ReorderLanguagesInput,
  UpdateLanguageInput,
} from '../types/resume';
import { lockReadyResume } from './resume-lock.service';
import { checkOrder } from './resume-order.service';

/**
 * Adds a language after the resume's existing ones and returns its id; a
 * repeated idempotency key returns the language it first created. Throws a 404
 * when the resume is not the user's or is not `READY`.
 */
export async function createLanguage({
  resumeId,
  userId,
  language,
  level,
  idempotencyKey,
}: CreateLanguageInput) {
  return prisma.$transaction(async (tx) => {
    // The lock also stops two creates from both missing the key or sharing a position.
    await lockReadyResume({ tx, resumeId, userId });

    const existing = await tx.language.findUnique({
      where: { resumeId_idempotencyKey: { resumeId, idempotencyKey } },
      select: { id: true },
    });
    if (existing) return existing;

    const { _max } = await tx.language.aggregate({
      where: { resumeId },
      _max: { position: true },
    });

    return tx.language.create({
      data: {
        resumeId,
        language,
        level,
        position: (_max.position ?? -1) + 1,
        idempotencyKey,
      },
      select: { id: true },
    });
  });
}

/**
 * Changes a language and its level. Throws a 404 when the resume is not the
 * user's or is not `READY`, or the language is not in it.
 */
export async function updateLanguage({
  resumeId,
  languageId,
  userId,
  language,
  level,
}: UpdateLanguageInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const { count } = await tx.language.updateMany({
      where: { id: languageId, resumeId },
      data: { language, level },
    });

    if (count === 0) {
      throw new AppError('Language not found', ErrorCode.NOT_FOUND, 404);
    }
  });
}

/**
 * Deletes a language and leaves the others' positions as they are. Throws a 404
 * when the resume is not the user's or is not `READY`, or the language is not
 * in it.
 */
export async function deleteLanguage({
  resumeId,
  languageId,
  userId,
}: LanguageInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const { count } = await tx.language.deleteMany({
      where: { id: languageId, resumeId },
    });

    if (count === 0) {
      throw new AppError('Language not found', ErrorCode.NOT_FOUND, 404);
    }
  });
}

/**
 * Sets each language's position to its place in `ids`. Throws a 404 when the
 * resume is not the user's or not `READY`, and a 409 when the unique ids are not
 * exactly its languages.
 */
export async function reorderLanguages({
  resumeId,
  userId,
  ids,
}: ReorderLanguagesInput) {
  await prisma.$transaction(async (tx) => {
    await lockReadyResume({ tx, resumeId, userId });

    const languages = await tx.language.findMany({
      where: { resumeId },
      select: { id: true },
    });

    const orderedIds = checkOrder({
      ids,
      rows: languages,
      message: 'Your languages changed. Try again.',
    });

    for (const [position, languageId] of orderedIds.entries()) {
      await tx.language.update({
        where: { id: languageId },
        data: { position },
      });
    }
  });
}
