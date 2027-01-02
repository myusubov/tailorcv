import { ErrorCode } from 'shared';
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

import { updateContact } from './resume-contact.service';

describe('updateContact', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    email: 'nora@example.com',
    phone: null,
  };

  beforeEach(() => {
    tx.resume.updateManyAndReturn
      .mockReset()
      .mockResolvedValue([{ status: 'READY' }]);
    tx.resume.update.mockReset();
  });

  it('saves only the sent email and a cleared phone, whether or not the resume has a contact', async () => {
    await updateContact(input);

    expect(tx.resume.update).toHaveBeenCalledWith({
      where: { id: 'resume-1' },
      data: {
        contact: {
          upsert: {
            create: { email: 'nora@example.com', phone: null },
            update: { email: 'nora@example.com', phone: null },
          },
        },
      },
    });
  });

  it('throws a 404 "Resume not found" and saves nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(updateContact(input)).rejects.toMatchObject({
      message: 'Resume not found',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.resume.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and saves nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(updateContact(input)).rejects.toMatchObject({
      message: 'Resume is not ready',
      errorCode: ErrorCode.NOT_FOUND,
      statusCode: 404,
    });
    expect(tx.resume.update).not.toHaveBeenCalled();
  });
});
