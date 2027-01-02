import { ErrorCode } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { tx, transaction } = vi.hoisted(() => {
  const tx = {
    resume: { updateManyAndReturn: vi.fn() },
    experience: {
      aggregate: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
      findFirst: vi.fn(),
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
  createExperience,
  deleteExperience,
  reorderExperiences,
  updateExperience,
} from './resume-experiences.service';

describe('createExperience', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    jobTitle: 'Frontend Developer',
    idempotencyKey: 'key-1',
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.experience.findUnique.mockReset().mockResolvedValue(null);
    tx.experience.aggregate
      .mockReset()
      .mockResolvedValue({ _max: { position: null } });
    tx.experience.create.mockReset().mockResolvedValue({ id: 'experience-1' });
  });

  it('returns the id of the new experience', async () => {
    tx.experience.create.mockResolvedValue({ id: 'experience-2' });

    const result = await createExperience(input);

    expect(result).toEqual({ id: 'experience-2' });
  });

  it('saves resumeId, jobTitle, idempotencyKey and position 0 when the resume has no experiences', async () => {
    await createExperience(input);

    expect(tx.experience.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          resumeId: 'resume-1',
          jobTitle: 'Frontend Developer',
          position: 0,
          idempotencyKey: 'key-1',
        },
      }),
    );
  });

  it('saves position 1 when the highest position is 0', async () => {
    tx.experience.aggregate.mockResolvedValue({ _max: { position: 0 } });

    await createExperience(input);

    expect(tx.experience.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ position: 1 }),
      }),
    );
  });

  it('locks the resume before it reads the highest position', async () => {
    await createExperience(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.experience.aggregate.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and creates nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(createExperience(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.create).not.toHaveBeenCalled();
  });

  it("returns the first experience's id and creates nothing for a repeated idempotencyKey", async () => {
    tx.experience.findUnique.mockResolvedValue({ id: 'experience-first' });

    await expect(createExperience(input)).resolves.toEqual({
      id: 'experience-first',
    });
    expect(tx.experience.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          resumeId_idempotencyKey: {
            resumeId: 'resume-1',
            idempotencyKey: 'key-1',
          },
        },
      }),
    );
    expect(tx.experience.create).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and creates nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(createExperience(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.create).not.toHaveBeenCalled();
  });
});

describe('deleteExperience', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    experienceId: 'experience-1',
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.experience.deleteMany.mockReset().mockResolvedValue({ count: 1 });
  });

  it('deletes only the experience with the given experienceId and resumeId', async () => {
    await deleteExperience(input);

    expect(tx.experience.deleteMany).toHaveBeenCalledWith({
      where: { id: 'experience-1', resumeId: 'resume-1' },
    });
  });

  it('throws a 404 "Resume not found" and deletes nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(deleteExperience(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and deletes nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(deleteExperience(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Experience not found" when no experience matches', async () => {
    tx.experience.deleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteExperience(input)).rejects.toMatchObject({
      message: 'Experience not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('locks the resume before it deletes the experience', async () => {
    await deleteExperience(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.experience.deleteMany.mock.invocationCallOrder[0]);
  });
});

describe('reorderExperiences', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    ids: ['experience-1', 'experience-2', 'experience-3'],
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.experience.findMany
      .mockReset()
      .mockResolvedValue([
        { id: 'experience-1' },
        { id: 'experience-2' },
        { id: 'experience-3' },
      ]);
    tx.experience.update.mockReset();
  });

  it('sets positions 0, 1 and 2 in the order of ids', async () => {
    const ids = ['experience-3', 'experience-1', 'experience-2'];

    await reorderExperiences({ ...input, ids });

    expect(tx.experience.update).toHaveBeenCalledTimes(ids.length);
    for (const [position, id] of ids.entries()) {
      expect(tx.experience.update).toHaveBeenCalledWith({
        where: { id },
        data: { position },
      });
    }
  });

  it('throws a 409 and sets no position when one of the experiences is missing from ids', async () => {
    tx.experience.findMany.mockResolvedValue([
      { id: 'experience-1' },
      { id: 'experience-2' },
      { id: 'experience-3' },
      { id: 'experience-4' },
    ]);

    await expect(reorderExperiences(input)).rejects.toMatchObject({
      message: 'Your experiences changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.experience.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume not found" and sets no position when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(reorderExperiences(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and sets no position for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(reorderExperiences(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the experiences', async () => {
    await reorderExperiences(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.experience.findMany.mock.invocationCallOrder[0]);
  });
});

// The date rules themselves are tested with `updateProject`, which shares them.
describe('updateExperience', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    experienceId: 'experience-1',
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.experience.findFirst.mockReset().mockResolvedValue({
      startDate: new Date('2025-01-01'),
      endDate: new Date('2025-06-01'),
    });
    tx.experience.update.mockReset();
  });

  it('saves the sent jobTitle and company and leaves the stored dates', async () => {
    await updateExperience({
      ...input,
      jobTitle: 'Team Lead',
      company: null,
    });

    expect(tx.experience.update).toHaveBeenCalledWith({
      where: { id: 'experience-1' },
      data: {
        jobTitle: 'Team Lead',
        company: null,
        startDate: undefined,
        endDate: undefined,
      },
    });
  });

  it('saves a sent startDate and endDate as the first day of each month', async () => {
    await updateExperience({
      ...input,
      startDate: '2025-02',
      endDate: '2025-04',
    });

    expect(tx.experience.update).toHaveBeenCalledWith({
      where: { id: 'experience-1' },
      data: {
        startDate: new Date('2025-02-01'),
        endDate: new Date('2025-04-01'),
      },
    });
  });

  it('throws a 400 and updates nothing for an endDate before the stored startDate', async () => {
    await expect(
      updateExperience({ ...input, endDate: '2024-12' }),
    ).rejects.toMatchObject({
      message: 'The end date cannot be before the start date',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 400,
    });
    expect(tx.experience.update).not.toHaveBeenCalled();
  });

  it('looks for the experienceId only inside the resumeId', async () => {
    await updateExperience({ ...input, jobTitle: 'Team Lead' });

    expect(tx.experience.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'experience-1', resumeId: 'resume-1' },
      }),
    );
  });

  it('throws a 404 "Experience not found" and updates nothing when no experience matches', async () => {
    tx.experience.findFirst.mockResolvedValue(null);

    await expect(
      updateExperience({ ...input, jobTitle: 'Team Lead' }),
    ).rejects.toMatchObject({
      message: 'Experience not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume not found" and updates nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(
      updateExperience({ ...input, jobTitle: 'Team Lead' }),
    ).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and updates nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(
      updateExperience({ ...input, jobTitle: 'Team Lead' }),
    ).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.experience.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the experience', async () => {
    await updateExperience({ ...input, jobTitle: 'Team Lead' });

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.experience.findFirst.mock.invocationCallOrder[0]);
  });
});
