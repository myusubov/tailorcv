import { ErrorCode } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { tx, transaction } = vi.hoisted(() => {
  const tx = {
    resume: { updateManyAndReturn: vi.fn() },
    certification: {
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
  createCertification,
  deleteCertification,
  reorderCertifications,
  updateCertification,
} from './resume-certifications.service';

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
const certificationNotFound = {
  message: 'Certification not found',
  errorCode: ErrorCode.NOT_FOUND,
  statusCode: 404,
};

beforeEach(() => {
  vi.resetAllMocks();
  transaction.mockImplementation((run) => run(tx));
  tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'READY' }]);
});

describe('createCertification', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    name: 'Cloud Practitioner',
    idempotencyKey: 'key-1',
  };

  beforeEach(() => {
    tx.certification.findUnique.mockResolvedValue(null);
    tx.certification.aggregate.mockResolvedValue({ _max: { position: null } });
    tx.certification.create.mockResolvedValue({ id: 'certification-1' });
  });

  it('saves resumeId, name, idempotencyKey and position 0 when the resume has no certifications', async () => {
    await expect(createCertification(input)).resolves.toEqual({
      id: 'certification-1',
    });

    expect(tx.certification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          resumeId: 'resume-1',
          name: 'Cloud Practitioner',
          position: 0,
          idempotencyKey: 'key-1',
        },
      }),
    );
  });

  it('saves position 1 when the highest position is 0', async () => {
    tx.certification.aggregate.mockResolvedValue({ _max: { position: 0 } });

    await createCertification(input);

    expect(tx.certification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ position: 1 }),
      }),
    );
  });

  it("returns the first certification's id and creates nothing for a repeated idempotencyKey", async () => {
    tx.certification.findUnique.mockResolvedValue({
      id: 'certification-first',
    });

    await expect(createCertification(input)).resolves.toEqual({
      id: 'certification-first',
    });
    expect(tx.certification.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          resumeId_idempotencyKey: {
            resumeId: 'resume-1',
            idempotencyKey: 'key-1',
          },
        },
      }),
    );
    expect(tx.certification.create).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the highest position', async () => {
    await createCertification(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.certification.aggregate.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and creates nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(createCertification(input)).rejects.toMatchObject(
      resumeNotFound,
    );
    expect(tx.certification.create).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and creates nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(createCertification(input)).rejects.toMatchObject(
      resumeNotReady,
    );
    expect(tx.certification.create).not.toHaveBeenCalled();
  });
});

describe('updateCertification', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    certificationId: 'certification-1',
  };

  beforeEach(() => {
    tx.certification.findFirst.mockResolvedValue({
      issueDate: new Date('2025-01-01'),
      expirationDate: null,
    });
  });

  it('saves the sent name and issuer and leaves the stored dates', async () => {
    await updateCertification({ ...input, name: 'Architect', issuer: null });

    expect(tx.certification.update).toHaveBeenCalledWith({
      where: { id: 'certification-1' },
      data: {
        name: 'Architect',
        issuer: null,
        issueDate: undefined,
        expirationDate: undefined,
      },
    });
  });

  it('saves a sent issueDate and a future expirationDate in their own columns', async () => {
    await updateCertification({
      ...input,
      issueDate: '2025-02',
      expirationDate: '2099-02',
    });

    expect(tx.certification.update).toHaveBeenCalledWith({
      where: { id: 'certification-1' },
      data: {
        issueDate: new Date('2025-02-01'),
        expirationDate: new Date('2099-02-01'),
      },
    });
  });

  it('throws a 400 and updates nothing for an issueDate in the future', async () => {
    await expect(
      updateCertification({ ...input, issueDate: '2099-01' }),
    ).rejects.toMatchObject({
      message: 'A date cannot be in the future',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 400,
    });
    expect(tx.certification.update).not.toHaveBeenCalled();
  });

  it('throws a 400 and updates nothing for an expirationDate before the stored issueDate', async () => {
    await expect(
      updateCertification({ ...input, expirationDate: '2024-12' }),
    ).rejects.toMatchObject({
      message: 'The expiry date cannot be before the issue date',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 400,
    });
    expect(tx.certification.update).not.toHaveBeenCalled();
  });

  it('looks for the certificationId only inside the resumeId', async () => {
    await updateCertification({ ...input, name: 'Architect' });

    expect(tx.certification.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'certification-1', resumeId: 'resume-1' },
      }),
    );
  });

  it('throws a 404 "Certification not found" and updates nothing when no certification matches', async () => {
    tx.certification.findFirst.mockResolvedValue(null);

    await expect(
      updateCertification({ ...input, name: 'Architect' }),
    ).rejects.toMatchObject(certificationNotFound);
    expect(tx.certification.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the certification', async () => {
    await updateCertification({ ...input, name: 'Architect' });

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.certification.findFirst.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and updates nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(
      updateCertification({ ...input, name: 'Architect' }),
    ).rejects.toMatchObject(resumeNotFound);
    expect(tx.certification.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and updates nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(
      updateCertification({ ...input, name: 'Architect' }),
    ).rejects.toMatchObject(resumeNotReady);
    expect(tx.certification.update).not.toHaveBeenCalled();
  });
});

describe('deleteCertification', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    certificationId: 'certification-1',
  };

  beforeEach(() => {
    tx.certification.deleteMany.mockResolvedValue({ count: 1 });
  });

  it('deletes only the certification with the given certificationId and resumeId', async () => {
    await deleteCertification(input);

    expect(tx.certification.deleteMany).toHaveBeenCalledWith({
      where: { id: 'certification-1', resumeId: 'resume-1' },
    });
  });

  it('throws a 404 "Certification not found" when no certification matches', async () => {
    tx.certification.deleteMany.mockResolvedValue({ count: 0 });

    await expect(deleteCertification(input)).rejects.toMatchObject(
      certificationNotFound,
    );
  });

  it('locks the resume before it deletes the certification', async () => {
    await deleteCertification(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.certification.deleteMany.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and deletes nothing when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(deleteCertification(input)).rejects.toMatchObject(
      resumeNotFound,
    );
    expect(tx.certification.deleteMany).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and deletes nothing for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(deleteCertification(input)).rejects.toMatchObject(
      resumeNotReady,
    );
    expect(tx.certification.deleteMany).not.toHaveBeenCalled();
  });
});

describe('reorderCertifications', () => {
  const input = {
    resumeId: 'resume-1',
    userId: 'user-1',
    ids: ['certification-2', 'certification-1'],
  };

  beforeEach(() => {
    tx.certification.findMany.mockResolvedValue([
      { id: 'certification-1' },
      { id: 'certification-2' },
    ]);
  });

  it('sets positions 0 and 1 in the order of ids', async () => {
    await reorderCertifications(input);

    expect(tx.certification.update.mock.calls).toEqual([
      [{ where: { id: 'certification-2' }, data: { position: 0 } }],
      [{ where: { id: 'certification-1' }, data: { position: 1 } }],
    ]);
  });

  it('throws a 409 and sets no position when one of the certifications is missing from ids', async () => {
    await expect(
      reorderCertifications({ ...input, ids: ['certification-1'] }),
    ).rejects.toMatchObject({
      message: 'Your certifications changed. Try again.',
      errorCode: ErrorCode.BAD_REQUEST,
      statusCode: 409,
    });
    expect(tx.certification.update).not.toHaveBeenCalled();
  });

  it('locks the resume before it reads the certifications', async () => {
    await reorderCertifications(input);

    expect(
      tx.resume.updateManyAndReturn.mock.invocationCallOrder[0],
    ).toBeLessThan(tx.certification.findMany.mock.invocationCallOrder[0]);
  });

  it('throws a 404 "Resume not found" and sets no position when the resume is not the user\'s', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([]);

    await expect(reorderCertifications(input)).rejects.toMatchObject(
      resumeNotFound,
    );
    expect(tx.certification.update).not.toHaveBeenCalled();
  });

  it('throws a 404 "Resume is not ready" and sets no position for a GENERATING resume', async () => {
    tx.resume.updateManyAndReturn.mockResolvedValue([{ status: 'GENERATING' }]);

    await expect(reorderCertifications(input)).rejects.toMatchObject(
      resumeNotReady,
    );
    expect(tx.certification.update).not.toHaveBeenCalled();
  });
});
