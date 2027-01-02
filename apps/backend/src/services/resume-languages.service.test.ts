import { ErrorCode } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { tx, transaction } = vi.hoisted(() => {
  const tx = {
    resume: { updateManyAndReturn: vi.fn() },
    language: {
      aggregate: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
    },
  };
  return {
    tx,
    transaction: vi.fn((run: (client: typeof tx) => Promise<unknown>) =>
      run(tx),
    ),
  };
});

// The real prisma client needs a database; these tests only check the query it is given.
vi.mock('../lib', () => ({
  prisma: { $transaction: transaction },
  logger: {},
}));

import {
  createLanguage,
  deleteLanguage,
  reorderLanguages,
  updateLanguage,
} from './resume-languages.service';

const resetResume = () =>
  tx.resume.updateManyAndReturn
    .mockReset()
    .mockResolvedValue([{ status: 'READY' }]);

describe('createLanguage', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    language: 'Swedish',
    level: 'Native',
    idempotencyKey: 'key-1',
  };

  beforeEach(() => {
    resetResume();
    tx.language.findUnique.mockReset().mockResolvedValue(null);
    tx.language.aggregate
      .mockReset()
      .mockResolvedValue({ _max: { position: null } });
    tx.language.create.mockReset().mockResolvedValue({ id: 'language-1' });
  });

  it('returns the id of the new language', async () => {
    tx.language.create.mockResolvedValue({ id: 'language-2' });

    await expect(createLanguage(input)).resolves.toEqual({ id: 'language-2' });
  });

  it('saves position 0 when the resume has no languages yet', async () => {
    await createLanguage(input);

    expect(tx.language.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          resumeId: 'resume-1',
          language: 'Swedish',
          level: 'Native',
          position: 0,
          idempotencyKey: 'key-1',
        },
      }),
    );
  });

  it('saves position 1 when the highest position is 0', async () => {
    tx.language.aggregate.mockResolvedValue({ _max: { position: 0 } });

    await createLanguage(input);

    expect(tx.language.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ position: 1 }),
      }),
    );
  });

  it('throws a 404 "Resume not found" and creates nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(createLanguage(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.language.create).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and creates nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(createLanguage(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.language.create).not.toHaveBeenCalled();
  });

  it('updates the resume before it reads the highest position', async () => {
    await createLanguage(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.language.aggregate.mock.invocationCallOrder[0]);
  });

  it("returns the first language's id and creates nothing for a repeated idempotencyKey", async () => {
    tx.language.findUnique.mockResolvedValue({ id: 'language-first' });

    await expect(createLanguage(input)).resolves.toEqual({
      id: 'language-first',
    });
    expect(tx.language.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          resumeId_idempotencyKey: {
            resumeId: 'resume-1',
            idempotencyKey: 'key-1',
          },
        },
      }),
    );
    expect(tx.language.create).not.toHaveBeenCalled();
  });
});

describe('updateLanguage', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    languageId: 'language-1',
    level: 'Fluent',
  };

  beforeEach(() => {
    resetResume();
    tx.language.updateMany.mockReset().mockResolvedValue({ count: 1 });
  });

  it('updates only the language with the given languageId and resumeId', async () => {
    await updateLanguage(input);

    expect(tx.language.updateMany).toHaveBeenCalledWith({
      where: { id: 'language-1', resumeId: 'resume-1' },
      data: { level: 'Fluent' },
    });
  });

  it('throws a 404 "Resume not found" and updates nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(updateLanguage(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.language.updateMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and updates nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(updateLanguage(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.language.updateMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Language not found" when no language matches', async () => {
    tx.language.updateMany.mockResolvedValue({ count: 0 });

    await expect(updateLanguage(input)).rejects.toMatchObject({
      message: 'Language not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });
});

describe('deleteLanguage', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    languageId: 'language-1',
  };

  beforeEach(() => {
    resetResume();
    tx.language.deleteMany.mockReset().mockResolvedValue({ count: 1 });
  });

  it('deletes only the language with the given languageId and resumeId', async () => {
    await deleteLanguage(input);

    expect(tx.language.deleteMany).toHaveBeenCalledWith({
      where: { id: 'language-1', resumeId: 'resume-1' },
    });
  });

  it('throws a 404 "Resume not found" and deletes nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(deleteLanguage(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.language.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and deletes nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(deleteLanguage(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.language.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Language not found" when no language matches', async () => {
    tx.language.deleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteLanguage(input)).rejects.toMatchObject({
      message: 'Language not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('updates the resume before it deletes the language', async () => {
    await deleteLanguage(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.language.deleteMany.mock.invocationCallOrder[0]);
  });
});

describe('reorderLanguages', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    ids: ['language-1', 'language-2', 'language-3'],
  };

  beforeEach(() => {
    resetResume();
    tx.language.findMany
      .mockReset()
      .mockResolvedValue([
        { id: 'language-1' },
        { id: 'language-2' },
        { id: 'language-3' },
      ]);
    tx.language.update.mockReset();
  });

  it('throws a 404 "Resume not found" when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(reorderLanguages(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('throws a 404 "Resume is not ready" for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(reorderLanguages(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('sets positions 0, 1 and 2 in the order of ids', async () => {
    const ids = ['language-3', 'language-1', 'language-2'];

    await reorderLanguages({ ...input, ids });

    expect(tx.language.update).toHaveBeenCalledTimes(ids.length);
    for (const [position, id] of ids.entries()) {
      expect(tx.language.update).toHaveBeenCalledWith({
        where: { id },
        data: { position },
      });
    }
  });

  it('sets positions with no gap when an id is repeated', async () => {
    await reorderLanguages({
      ...input,
      ids: ['language-3', 'language-1', 'language-3', 'language-2'],
    });

    const expectedIds = ['language-3', 'language-1', 'language-2'];
    expect(tx.language.update).toHaveBeenCalledTimes(expectedIds.length);
    for (const [position, id] of expectedIds.entries()) {
      expect(tx.language.update).toHaveBeenCalledWith({
        where: { id },
        data: { position },
      });
    }
  });

  it('throws a 409 and sets no position when one of the languages is missing from ids', async () => {
    tx.language.findMany.mockResolvedValue([
      { id: 'language-1' },
      { id: 'language-2' },
      { id: 'language-3' },
      { id: 'language-4' },
    ]);

    await expect(reorderLanguages(input)).rejects.toMatchObject({
      message: 'Your languages changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.language.update).not.toHaveBeenCalled();
  });

  it('throws a 409 and sets no position when ids swaps one language for an unknown id', async () => {
    tx.language.findMany.mockResolvedValue([
      { id: 'language-1' },
      { id: 'language-2' },
      { id: 'language-4' },
    ]);

    await expect(reorderLanguages(input)).rejects.toMatchObject({
      message: 'Your languages changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.language.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the languages', async () => {
    await reorderLanguages(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.language.findMany.mock.invocationCallOrder[0]);
  });
});
