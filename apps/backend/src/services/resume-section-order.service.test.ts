import { ErrorCode, RESUME_SECTIONS } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { tx, transaction } = vi.hoisted(() => {
  const tx = {
    resume: { updateManyAndReturn: vi.fn(), update: vi.fn() },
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

import { updateSectionOrder } from './resume-section-order.service';

describe('updateSectionOrder', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    sectionOrder: [...RESUME_SECTIONS].reverse(),
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.resume.update.mockReset();
  });

  it('saves sectionOrder as sent on the resume with the given resumeId', async () => {
    await updateSectionOrder(input);

    expect(tx.resume.update).toHaveBeenCalledWith({
      where: { id: 'resume-1' },
      data: { sectionOrder: [...RESUME_SECTIONS].reverse() },
    });
  });

  it('throws a 404 "Resume not found" and saves nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(updateSectionOrder(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.resume.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and saves nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(updateSectionOrder(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.resume.update).not.toHaveBeenCalled();
  });
});
