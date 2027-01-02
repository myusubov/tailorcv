import { ErrorCode } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { tx, transaction } = vi.hoisted(() => {
  const tx = {
    resume: { updateManyAndReturn: vi.fn() },
    education: {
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
  createEducation,
  deleteEducation,
  reorderEducations,
  updateEducation,
} from './resume-educations.service';

const resumeNotFound = {
  message: 'Resume not found',
  errorCode: ErrorCode.NOT_FOUND,
  statusCode: 404,
};
const resumeNotReady = {
  message: 'Resume is not ready',
  errorCode: ErrorCode.NOT_FOUND,
  statusCode: 404,
};
const educationNotFound = {
  message: 'Education not found',
  errorCode: ErrorCode.NOT_FOUND,
  statusCode: 404,
};

beforeEach(() => {
  vi.resetAllMocks();
  transaction.mockImplementation((run) => run(tx));
  tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'READY' }]);
});

describe('createEducation', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    school: 'State University',
    idempotencyKey: 'key-1',
  };

  beforeEach(() => {
    tx.education.findUnique.mockResolvedValue(null);
    tx.education.aggregate.mockResolvedValue({ _max: { position: null } });
    tx.education.create.mockResolvedValue({ id: 'education-1' });
  });

  it('saves resumeId, school, idempotencyKey and position 0 when the resume has no educations', async () => {
    await expect(createEducation(input)).resolves.toEqual({
      id: 'education-1',
    });

    expect(tx.education.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          resumeId: 'resume-1',
          school: 'State University',
          position: 0,
          idempotencyKey: 'key-1',
        },
      }),
    );
  });

  it('saves position 1 when the highest position is 0', async () => {
    tx.education.aggregate.mockResolvedValue({ _max: { position: 0 } });

    await createEducation(input);

    expect(tx.education.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ position: 1 }),
      }),
    );
  });

  it("returns the first education's id and creates nothing for a repeated idempotencyKey", async () => {
    tx.education.findUnique.mockResolvedValue({ id: 'education-first' });

    await expect(createEducation(input)).resolves.toEqual({
      id: 'education-first',
    });
    expect(tx.education.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          resumeId_idempotencyKey: {
            resumeId: 'resume-1',
            idempotencyKey: 'key-1',
          },
        },
      }),
    );
    expect(tx.education.create).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the highest position', async () => {
    await createEducation(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.education.aggregate.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and creates nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(createEducation(input)).rejects.toMatchObject(resumeNotFound);
    expect(tx.education.create).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and creates nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(createEducation(input)).rejects.toMatchObject(resumeNotReady);
    expect(tx.education.create).not.toHaveBeenCalled();
  });
});

describe('updateEducation', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    educationId: 'education-1',
  };

  beforeEach(() => {
    tx.education.findFirst.mockResolvedValue({
      startDate: new Date('2025-01-01'),
      endDate: null,
    });
  });

  it('saves the sent school and degree and leaves the stored dates', async () => {
    await updateEducation({ ...input, school: 'City College', degree: null });

    expect(tx.education.update).toHaveBeenCalledWith({
      where: { id: 'education-1' },
      data: {
        school: 'City College',
        degree: null,
        startDate: undefined,
        endDate: undefined,
      },
    });
  });

  it('saves an endDate in the future, as for an expected graduation', async () => {
    await updateEducation({ ...input, endDate: '2099-06' });

    expect(tx.education.update).toHaveBeenCalledWith({
      where: { id: 'education-1' },
      data: { endDate: new Date('2099-06-01') },
    });
  });

  it('saves an endDate when there is no startDate', async () => {
    tx.education.findFirst.mockResolvedValue({
      startDate: null,
      endDate: null,
    });

    await updateEducation({ ...input, endDate: '2024-06' });

    expect(tx.education.update).toHaveBeenCalledWith({
      where: { id: 'education-1' },
      data: { endDate: new Date('2024-06-01') },
    });
  });

  it('throws a 400 and updates nothing for a startDate in the future', async () => {
    await expect(
      updateEducation({ ...input, startDate: '2099-01' }),
    ).rejects.toMatchObject({
      message: 'A date cannot be in the future',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 400,
    });
    expect(tx.education.update).not.toHaveBeenCalled();
  });

  it('throws a 400 and updates nothing for an endDate before the stored startDate', async () => {
    await expect(
      updateEducation({ ...input, endDate: '2024-12' }),
    ).rejects.toMatchObject({
      message: 'The end date cannot be before the start date',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 400,
    });
    expect(tx.education.update).not.toHaveBeenCalled();
  });

  it('looks for the educationId only inside the resumeId', async () => {
    await updateEducation({ ...input, school: 'City College' });

    expect(tx.education.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'education-1', resumeId: 'resume-1' },
      }),
    );
  });

  it('throws a 404 "Education not found" and updates nothing when no education matches', async () => {
    tx.education.findFirst.mockResolvedValue(null);

    await expect(
      updateEducation({ ...input, school: 'City College' }),
    ).rejects.toMatchObject(educationNotFound);
    expect(tx.education.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the education', async () => {
    await updateEducation({ ...input, school: 'City College' });

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.education.findFirst.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and updates nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(
      updateEducation({ ...input, school: 'City College' }),
    ).rejects.toMatchObject(resumeNotFound);
    expect(tx.education.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and updates nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(
      updateEducation({ ...input, school: 'City College' }),
    ).rejects.toMatchObject(resumeNotReady);
    expect(tx.education.update).not.toHaveBeenCalled();
  });
});

describe('deleteEducation', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    educationId: 'education-1',
  };

  beforeEach(() => {
    tx.education.deleteMany.mockResolvedValue({ count: 1 });
  });

  it('deletes only the education with the given educationId and resumeId', async () => {
    await deleteEducation(input);

    expect(tx.education.deleteMany).toHaveBeenCalledWith({
      where: { id: 'education-1', resumeId: 'resume-1' },
    });
  });

  it('throws a 404 "Education not found" when no education matches', async () => {
    tx.education.deleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteEducation(input)).rejects.toMatchObject(
      educationNotFound,
    );
  });

  it('locks the resume before it deletes the education', async () => {
    await deleteEducation(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.education.deleteMany.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and deletes nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(deleteEducation(input)).rejects.toMatchObject(resumeNotFound);
    expect(tx.education.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and deletes nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(deleteEducation(input)).rejects.toMatchObject(resumeNotReady);
    expect(tx.education.deleteMany).not.toHaveBeenCalled();
  });
});

describe('reorderEducations', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    ids: ['education-2', 'education-1'],
  };

  beforeEach(() => {
    tx.education.findMany.mockResolvedValue([
      { id: 'education-1' },
      { id: 'education-2' },
    ]);
  });

  it('sets positions 0 and 1 in the order of ids', async () => {
    await reorderEducations(input);

    expect(tx.education.update.mock.calls).toEqual([
      [{ where: { id: 'education-2' }, data: { position: 0 } }],
      [{ where: { id: 'education-1' }, data: { position: 1 } }],
    ]);
  });

  it('throws a 409 and sets no position when one of the educations is missing from ids', async () => {
    await expect(
      reorderEducations({ ...input, ids: ['education-1'] }),
    ).rejects.toMatchObject({
      message: 'Your educations changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.education.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the educations', async () => {
    await reorderEducations(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.education.findMany.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and sets no position when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(reorderEducations(input)).rejects.toMatchObject(
      resumeNotFound,
    );
    expect(tx.education.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and sets no position for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(reorderEducations(input)).rejects.toMatchObject(
      resumeNotReady,
    );
    expect(tx.education.update).not.toHaveBeenCalled();
  });
});
