import { ErrorCode } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { tx, transaction } = vi.hoisted(() => {
  const tx = {
    resume: { updateManyAndReturn: vi.fn() },
    skillGroup: {
      aggregate: vi.fn(),
      create: vi.fn(),
      findUnique: vi.fn(),
      deleteMany: vi.fn(),
      findMany: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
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
  createSkillGroup,
  deleteSkillGroup,
  reorderSkillGroups,
  updateSkillGroup,
} from './resume-skills.service';

describe('createSkillGroup', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    title: 'Languages',
    skills: ['TypeScript', 'SQL'],
    idempotencyKey: 'key-1',
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.skillGroup.findUnique.mockReset().mockResolvedValue(null);
    tx.skillGroup.aggregate
      .mockReset()
      .mockResolvedValue({ _max: { position: null } });
    tx.skillGroup.create.mockReset().mockResolvedValue({ id: 'group-1' });
  });

  describe('when the resume is READY', () => {
    it('returns the id of the new group', async () => {
      const result = await createSkillGroup(input);

      expect(result).toEqual({ id: 'group-1' });
    });

    it('saves the group with the resume id, title, skills and idempotencyKey it was given', async () => {
      await createSkillGroup(input);

      expect(tx.skillGroup.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            resumeId: 'resume-1',
            title: 'Languages',
            skills: ['TypeScript', 'SQL'],
            idempotencyKey: 'key-1',
          }),
        }),
      );
    });

    it('saves position 0 when the resume has no groups yet', async () => {
      await createSkillGroup(input);

      expect(tx.skillGroup.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ position: 0 }),
        }),
      );
    });

    it('saves position 1 when the highest position is 0', async () => {
      tx.skillGroup.aggregate.mockResolvedValue({ _max: { position: 0 } });

      await createSkillGroup(input);

      expect(tx.skillGroup.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({ position: 1 }),
        }),
      );
    });

    it("sets the resume's updatedAt to a new date", async () => {
      await createSkillGroup(input);

      expect(tx.resume.updateManyAndReturn).toHaveBeenCalledWith(
        expect.objectContaining({ data: { updatedAt: expect.any(Date) } }),
      );
    });

    it('updates the resume before it reads the highest position', async () => {
      await createSkillGroup(input);

      expect(
        tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
      ).toBeLessThan(tx.skillGroup.aggregate.mock.invocationCallOrder[0]);
    });

    it("returns the first group's id and creates nothing for a repeated idempotencyKey", async () => {
      tx.skillGroup.findUnique.mockResolvedValue({ id: 'group-first' });

      await expect(createSkillGroup(input)).resolves.toEqual({
        id: 'group-first',
      });
      expect(tx.skillGroup.findUnique).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            resumeId_idempotencyKey: {
              resumeId: 'resume-1',
              idempotencyKey: 'key-1',
            },
          },
        }),
      );
      expect(tx.skillGroup.create).not.toHaveBeenCalled();
    });
  });

  describe('when the resume is not found', () => {
    it('throws a 404 "Resume not found"', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([]);

      await expect(createSkillGroup(input)).rejects.toMatchObject({
        message: 'Resume not found',
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
    });

    it('does not create a group', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([]);

      await expect(createSkillGroup(input)).rejects.toThrow();

      expect(tx.skillGroup.create).not.toHaveBeenCalled();
    });
  });

  describe('when the resume is not READY', () => {
    it('throws a 404 "Resume is not ready" for a GENERATING resume', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([
        { status: 'GENERATING' },
      ]);

      await expect(createSkillGroup(input)).rejects.toMatchObject({
        message: 'Resume is not ready',
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
    });

    it('throws a 404 "Resume is not ready" for a FAILED resume', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'FAILED' }]);

      await expect(createSkillGroup(input)).rejects.toMatchObject({
        message: 'Resume is not ready',
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
    });

    it('does not create a group', async () => {
      tx.resume.updateManyAndReturn.mockResolvedValue([
        { status: 'GENERATING' },
      ]);

      await expect(createSkillGroup(input)).rejects.toThrow();

      expect(tx.skillGroup.create).not.toHaveBeenCalled();
    });
  });

  it("searches for the resume by its id and the user's id, so another user's resume is never found", async () => {
    await createSkillGroup(input);

    expect(tx.resume.updateManyAndReturn).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'resume-1', userId: 'user-1' },
      }),
    );
  });
});

describe('updateSkillGroup', () => {
  const input = {
    resumeId: 'resume-1',
    skillGroupId: 'group-1',
    userId: 'user-1',
    title: 'Languages',
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.skillGroup.updateMany.mockReset().mockResolvedValue({ count: 1 });
  });

  it('throws a 404 "Resume not found" when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(updateSkillGroup(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('throws a 404 "Resume is not ready" for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(updateSkillGroup(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('updates only the group with the given skillGroupId and resumeId', async () => {
    await updateSkillGroup(input);

    expect(tx.skillGroup.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'group-1', resumeId: 'resume-1' },
      }),
    );
  });

  it('throws a 404 "Skill group not found" when no group matches', async () => {
    tx.skillGroup.updateMany.mockResolvedValue({ count: 0 });

    await expect(updateSkillGroup(input)).rejects.toMatchObject({
      message: 'Skill group not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('saves only the title when only title is sent', async () => {
    await updateSkillGroup(input);

    expect(tx.skillGroup.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ data: { title: 'Languages' } }),
    );
  });

  it('updates the resume before it updates the group', async () => {
    await updateSkillGroup(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.skillGroup.updateMany.mock.invocationCallOrder[0]);
  });
});

describe('deleteSkillGroup', () => {
  const input = {
    resumeId: 'resume-1',
    skillGroupId: 'group-1',
    userId: 'user-1',
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.skillGroup.deleteMany.mockReset().mockResolvedValue({ count: 1 });
  });

  it('deletes only the group with the given skillGroupId and resumeId', async () => {
    await deleteSkillGroup(input);

    expect(tx.skillGroup.deleteMany).toHaveBeenCalledWith({
      where: { id: 'group-1', resumeId: 'resume-1' },
    });
  });

  it('throws a 404 "Resume not found" and deletes nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(deleteSkillGroup(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.skillGroup.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and deletes nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(deleteSkillGroup(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.skillGroup.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Skill group not found" when no group matches', async () => {
    tx.skillGroup.deleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteSkillGroup(input)).rejects.toMatchObject({
      message: 'Skill group not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('updates the resume before it deletes the group', async () => {
    await deleteSkillGroup(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.skillGroup.deleteMany.mock.invocationCallOrder[0]);
  });
});

describe('reorderSkillGroups', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    ids: ['group-1', 'group-2', 'group-3'],
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.skillGroup.findMany
      .mockReset()
      .mockResolvedValue([
        { id: 'group-1' },
        { id: 'group-2' },
        { id: 'group-3' },
      ]);
    tx.skillGroup.update.mockReset();
  });

  it('throws a 404 "Resume not found" when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(reorderSkillGroups(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('throws a 404 "Resume is not ready" for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(reorderSkillGroups(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
  });

  it('sets positions 0, 1 and 2 in the order of ids', async () => {
    const ids = ['group-3', 'group-1', 'group-2'];

    await reorderSkillGroups({ ...input, ids });

    expect(tx.skillGroup.update).toHaveBeenCalledTimes(ids.length);
    for (const [position, id] of ids.entries()) {
      expect(tx.skillGroup.update).toHaveBeenCalledWith({
        where: { id },
        data: { position },
      });
    }
  });

  it('sets positions with no gap when an id is repeated', async () => {
    await reorderSkillGroups({
      ...input,
      ids: ['group-3', 'group-1', 'group-3', 'group-2'],
    });

    const expectedIds = ['group-3', 'group-1', 'group-2'];
    expect(tx.skillGroup.update).toHaveBeenCalledTimes(expectedIds.length);
    for (const [position, id] of expectedIds.entries()) {
      expect(tx.skillGroup.update).toHaveBeenCalledWith({
        where: { id },
        data: { position },
      });
    }
  });

  it('throws a 409 and sets no position when one of the groups is missing from ids', async () => {
    tx.skillGroup.findMany.mockResolvedValue([
      { id: 'group-1' },
      { id: 'group-2' },
      { id: 'group-3' },
      { id: 'group-4' },
    ]);

    await expect(reorderSkillGroups(input)).rejects.toMatchObject({
      message: 'Your skill groups changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.skillGroup.update).not.toHaveBeenCalled();
  });

  it('throws a 409 and sets no position when ids swaps one group for an unknown id', async () => {
    tx.skillGroup.findMany.mockResolvedValue([
      { id: 'group-1' },
      { id: 'group-2' },
      { id: 'group-4' },
    ]);

    await expect(reorderSkillGroups(input)).rejects.toMatchObject({
      message: 'Your skill groups changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.skillGroup.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the groups', async () => {
    await reorderSkillGroups(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.skillGroup.findMany.mock.invocationCallOrder[0]);
  });
});
