import { ErrorCode } from 'shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { tx, transaction } = vi.hoisted(() => {
  const tx = {
    resume: { updateManyAndReturn: vi.fn() },
    project: {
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
  createProject,
  deleteProject,
  reorderProjects,
  updateProject,
} from './resume-projects.service';

describe('createProject', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    name: 'TailorCV',
    idempotencyKey: 'key-1',
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.project.findUnique.mockReset().mockResolvedValue(null);
    tx.project.aggregate
      .mockReset()
      .mockResolvedValue({ _max: { position: null } });
    tx.project.create.mockReset().mockResolvedValue({ id: 'project-1' });
  });

  describe('when the resume is READY', () => {
    it('returns the id of the new project', async () => {
      tx.project.create.mockResolvedValue({ id: 'project-2' });

      const result = await createProject(input);

      expect(result).toEqual({ id: 'project-2' });
    });

    it('saves the project with the resume id and name it was given', async () => {
      await createProject(input);

      expect(tx.project.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            resumeId: 'resume-1',
            name: 'TailorCV',
          }),
        }),
      );
    });

    it('saves position 0 when the resume has no projects yet', async () => {
      tx.project.aggregate.mockResolvedValue({ _max: { position: null } });

      await createProject(input);

      expect(tx.project.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            resumeId: 'resume-1',
            name: 'TailorCV',
            position: 0,
            idempotencyKey: 'key-1',
          },
        }),
      );
    });

    it('saves position 1 when the highest position is 0', async () => {
      tx.project.aggregate.mockResolvedValue({ _max: { position: 0 } });

      await createProject(input);

      expect(tx.project.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ position: 1 }),
        }),
      );
    });

    it('updates the resume before it reads the highest position', async () => {
      await createProject(input);

      expect(
        tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
      ).toBeLessThan(tx.project.aggregate.mock.invocationCallOrder[0]);
    });

    it("returns the first project's id and creates nothing for a repeated idempotencyKey", async () => {
      tx.project.findUnique.mockResolvedValue({ id: 'project-first' });

      await expect(createProject(input)).resolves.toEqual({
        id: 'project-first',
      });
      expect(tx.project.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            resumeId_idempotencyKey: {
              resumeId: 'resume-1',
              idempotencyKey: 'key-1',
            },
          },
        }),
      );
      expect(tx.project.create).not.toHaveBeenCalled();
    });
  });

  describe('when the resume is not found', () => {
    it('throws a 404 "Resume not found" and creates no project', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([]);

      await expect(createProject(input)).rejects.toMatchObject({
        message: 'Resume not found',
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
      expect(tx.project.create).not.toHaveBeenCalled();
    });
  });

  describe('when the resume is not READY', () => {
    it('throws a 404 "Resume is not ready" and creates no project', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([
        { status: 'GENERATING' },
      ]);

      await expect(createProject(input)).rejects.toMatchObject({
        message: 'Resume is not ready',
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
      expect(tx.project.create).not.toHaveBeenCalled();
    });
  });
});

describe('deleteProject', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    projectId: 'project-1',
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.project.deleteMany.mockReset().mockResolvedValue({ count: 1 });
  });

  it('deletes only the project with the given projectId and resumeId', async () => {
    await deleteProject(input);

    expect(tx.project.deleteMany).toHaveBeenCalledWith({
      where: { id: 'project-1', resumeId: 'resume-1' },
    });
  });

  it('throws a 404 "Resume not found" and deletes nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(deleteProject(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.project.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and deletes nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(deleteProject(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.project.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Project not found" when no project matches', async () => {
    tx.project.deleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteProject(input)).rejects.toMatchObject({
      message: 'Project not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('updates the resume before it deletes the project', async () => {
    await deleteProject(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.project.deleteMany.mock.invocationCallOrder[0]);
  });
});

describe('reorderProjects', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    ids: ['project-1', 'project-2', 'project-3'],
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.project.findMany
      .mockReset()
      .mockResolvedValue([
        { id: 'project-1' },
        { id: 'project-2' },
        { id: 'project-3' },
      ]);
    tx.project.update.mockReset();
  });

  it('throws a 404 "Resume not found" when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(reorderProjects(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('throws a 404 "Resume is not ready" for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(reorderProjects(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('sets positions 0, 1 and 2 in the order of ids', async () => {
    const ids = ['project-3', 'project-1', 'project-2'];

    await reorderProjects({ ...input, ids });

    expect(tx.project.update).toHaveBeenCalledTimes(ids.length);
    for (const [position, id] of ids.entries()) {
      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id },
        data: { position },
      });
    }
  });

  it('sets positions with no gap when an id is repeated', async () => {
    await reorderProjects({
      ...input,
      ids: ['project-3', 'project-1', 'project-3', 'project-2'],
    });

    const expectedIds = ['project-3', 'project-1', 'project-2'];
    expect(tx.project.update).toHaveBeenCalledTimes(expectedIds.length);
    for (const [position, id] of expectedIds.entries()) {
      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id },
        data: { position },
      });
    }
  });

  it('throws a 409 and sets no position when one of the projects is missing from ids', async () => {
    tx.project.findMany.mockResolvedValue([
      { id: 'project-1' },
      { id: 'project-2' },
      { id: 'project-3' },
      { id: 'project-4' },
    ]);

    await expect(reorderProjects(input)).rejects.toMatchObject({
      message: 'Your projects changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.project.update).not.toHaveBeenCalled();
  });

  it('throws a 409 and sets no position when ids swaps one project for an unknown id', async () => {
    tx.project.findMany.mockResolvedValue([
      { id: 'project-1' },
      { id: 'project-2' },
      { id: 'project-4' },
    ]);

    await expect(reorderProjects(input)).rejects.toMatchObject({
      message: 'Your projects changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.project.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the projects', async () => {
    await reorderProjects(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.project.findMany.mock.invocationCallOrder[0]);
  });
});

describe('updateProject', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    projectId: 'project-1',
  };
  const datedProject = {
    id: 'project-1',
    startDate: new Date('2025-01-01'),
    endDate: new Date('2025-06-01'),
  };
  const undatedProject = { id: 'project-1', startDate: null, endDate: null };

  beforeEach(() => {
    // The future-date rule depends on today.
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-02T12:00:00.000Z'));
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.project.findFirst.mockReset().mockResolvedValue(datedProject);
    tx.project.update.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('when the resume or project cannot be edited', () => {
    it('throws a 404 "Resume not found" and updates nothing when the resume is not the user\'s', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([]);

      await expect(
        updateProject({ ...input, name: 'Renamed' }),
      ).rejects.toMatchObject({
        message: 'Resume not found',
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });

    it('throws a 404 "Resume is not ready" and updates nothing for a GENERATING resume', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([
        { status: 'GENERATING' },
      ]);

      await expect(
        updateProject({ ...input, name: 'Renamed' }),
      ).rejects.toMatchObject({
        message: 'Resume is not ready',
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });

    it('throws a 404 "Project not found" and updates nothing when no project matches', async () => {
      tx.project.findFirst.mockResolvedValue(null);

      await expect(
        updateProject({ ...input, name: 'Renamed' }),
      ).rejects.toMatchObject({
        message: 'Project not found',
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });
  });

  describe('when a date is in the future', () => {
    it('throws a 400 and updates nothing for a startDate of next month', async () => {
      tx.project.findFirst.mockResolvedValue(undatedProject);

      await expect(
        updateProject({ ...input, startDate: '2027-02' }),
      ).rejects.toMatchObject({
        message: 'A date cannot be in the future',
        errorCode: ErrorCode.BAD_REQUEST,
        statusCode: 400,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });

    it('throws a 400 and updates nothing for an endDate of next month', async () => {
      await expect(
        updateProject({ ...input, endDate: '2027-02' }),
      ).rejects.toMatchObject({
        message: 'A date cannot be in the future',
        errorCode: ErrorCode.BAD_REQUEST,
        statusCode: 400,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });
  });

  describe('when there would be an endDate without a startDate', () => {
    it('throws a 400 and updates nothing for an endDate on a project with no dates', async () => {
      tx.project.findFirst.mockResolvedValue(undatedProject);

      await expect(
        updateProject({ ...input, endDate: '2025-05' }),
      ).rejects.toMatchObject({
        message: 'An end date needs a start date',
        errorCode: ErrorCode.BAD_REQUEST,
        statusCode: 400,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });

    it('throws a 400 and updates nothing for a null startDate while an endDate is stored', async () => {
      await expect(
        updateProject({ ...input, startDate: null }),
      ).rejects.toMatchObject({
        message: 'An end date needs a start date',
        errorCode: ErrorCode.BAD_REQUEST,
        statusCode: 400,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });
  });

  describe('when the endDate would be before the startDate', () => {
    it('throws a 400 and updates nothing for an endDate before the stored startDate', async () => {
      await expect(
        updateProject({ ...input, endDate: '2024-12' }),
      ).rejects.toMatchObject({
        message: 'The end date cannot be before the start date',
        errorCode: ErrorCode.BAD_REQUEST,
        statusCode: 400,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });

    it('throws a 400 and updates nothing for a startDate after the stored endDate', async () => {
      await expect(
        updateProject({ ...input, startDate: '2025-08' }),
      ).rejects.toMatchObject({
        message: 'The end date cannot be before the start date',
        errorCode: ErrorCode.BAD_REQUEST,
        statusCode: 400,
      });
      expect(tx.project.update).not.toHaveBeenCalled();
    });
  });

  describe('when the dates are allowed', () => {
    it('saves an endDate of the current month', async () => {
      await updateProject({ ...input, endDate: '2027-01' });

      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id: 'project-1' },
        data: { startDate: undefined, endDate: new Date('2027-01-01') },
      });
    });

    it('saves a startDate of February when it is already February at UTC+14', async () => {
      vi.setSystemTime(new Date('2027-01-31T11:00:00.000Z'));
      tx.project.findFirst.mockResolvedValue(undatedProject);

      await updateProject({ ...input, startDate: '2027-02' });

      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id: 'project-1' },
        data: { startDate: new Date('2027-02-01'), endDate: undefined },
      });
    });

    it('saves a startDate on a project with no endDate', async () => {
      tx.project.findFirst.mockResolvedValue(undatedProject);

      await updateProject({ ...input, startDate: '2025-03' });

      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id: 'project-1' },
        data: { startDate: new Date('2025-03-01'), endDate: undefined },
      });
    });

    it('saves a startDate and endDate in the same month', async () => {
      await updateProject({
        ...input,
        startDate: '2025-03',
        endDate: '2025-03',
      });

      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id: 'project-1' },
        data: {
          startDate: new Date('2025-03-01'),
          endDate: new Date('2025-03-01'),
        },
      });
    });

    it('saves both dates moved past the stored endDate', async () => {
      await updateProject({
        ...input,
        startDate: '2025-08',
        endDate: '2025-10',
      });

      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id: 'project-1' },
        data: {
          startDate: new Date('2025-08-01'),
          endDate: new Date('2025-10-01'),
        },
      });
    });

    it('saves a startDate after the stored endDate when endDate is null', async () => {
      await updateProject({ ...input, startDate: '2025-08', endDate: null });

      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id: 'project-1' },
        data: { startDate: new Date('2025-08-01'), endDate: null },
      });
    });

    it('clears both dates when startDate and endDate are null', async () => {
      await updateProject({ ...input, startDate: null, endDate: null });

      expect(tx.project.update).toHaveBeenCalledWith({
        where: { id: 'project-1' },
        data: { startDate: null, endDate: null },
      });
    });
  });

  it('looks for the projectId only inside the resumeId', async () => {
    await updateProject({ ...input, name: 'Renamed' });

    expect(tx.project.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'project-1', resumeId: 'resume-1' },
      }),
    );
  });

  it('locks the resume before it reads the project', async () => {
    await updateProject({ ...input, name: 'Renamed' });

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.project.findFirst.mock.invocationCallOrder[0]);
  });

  it('leaves the stored dates as they are when only name is sent', async () => {
    await updateProject({ ...input, name: 'Renamed' });

    expect(tx.project.update).toHaveBeenCalledWith({
      where: { id: 'project-1' },
      data: { name: 'Renamed', startDate: undefined, endDate: undefined },
    });
  });
});
