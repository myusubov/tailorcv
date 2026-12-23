import { ApiError } from '@google/genai';
import { RequestError } from '@octokit/request-error';
import { ErrorCode } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Prisma } from '../../prisma/generated/client/client.js';
import { AppError } from '../utils/AppError';

const mocks = vi.hoisted(() => ({
  queueAdd: vi.fn(),
  queueRemove: vi.fn(),
  getResumeByIdForWorker: vi.fn(),
  getResumeIdForUser: vi.fn(),
  resetFailedResume: vi.fn(),
  updateResumeRepositoriesStatus: vi.fn(),
  getStoredAnalyses: vi.fn(),
  markResumeFailed: vi.fn(),
  saveResumeContent: vi.fn(),
  getGithubConnection: vi.fn(),
  getValidInstallationToken: vi.fn(),
  analyzeGithubRepositories: vi.fn(),
  storeAnalyses: vi.fn(),
  generateResumeContent: vi.fn(),
}));

vi.mock('../lib/logger', () => ({
  logger: { warn: vi.fn(), info: vi.fn(), error: vi.fn() },
}));
vi.mock('../lib/resume-queue', () => ({
  resumeGenerationQueue: { add: mocks.queueAdd, remove: mocks.queueRemove },
}));
vi.mock('./github.service', () => ({
  getGithubConnection: mocks.getGithubConnection,
  getValidInstallationToken: mocks.getValidInstallationToken,
}));
vi.mock('./resume.service', () => ({
  getResumeByIdForWorker: mocks.getResumeByIdForWorker,
  getResumeIdForUser: mocks.getResumeIdForUser,
  resetFailedResume: mocks.resetFailedResume,
  updateResumeRepositoriesStatus: mocks.updateResumeRepositoriesStatus,
  markResumeFailed: mocks.markResumeFailed,
  saveResumeContent: mocks.saveResumeContent,
}));
vi.mock('./github-analysis.service', () => ({
  analyzeGithubRepositories: mocks.analyzeGithubRepositories,
}));
vi.mock('./analysis.service', () => ({
  storeAnalyses: mocks.storeAnalyses,
  getStoredAnalyses: mocks.getStoredAnalyses,
}));
vi.mock('./resume-ai.service', () => ({
  generateResumeContent: mocks.generateResumeContent,
}));

import {
  enqueueResumeGeneration,
  failResumeGeneration,
  generateResume,
  retryResumeGeneration,
} from './resume-generation.service';

const summaries = [
  { marker: 'summary-101', repository: { id: 101 } },
  { marker: 'summary-202', repository: { id: 202 } },
];
const content = { headline: 'Generated headline' };

function makeRepository(
  id: number,
  status: 'PENDING' | 'ANALYZED' | 'FAILED' = 'PENDING',
) {
  return {
    id: `row-${id}`,
    resumeId: 'resume-1',
    githubRepoId: String(id),
    repoFullName: `owner/repo-${id}`,
    status,
  };
}

type StatusUpdate = { status: string; githubRepoIds: string[] };

function statusUpdates(status: string) {
  return mocks.updateResumeRepositoriesStatus.mock.calls
    .map(([update]) => update as StatusUpdate)
    .filter((update: StatusUpdate) => update.status === status);
}

describe('enqueueResumeGeneration', () => {
  beforeEach(() => {
    mocks.queueAdd.mockReset().mockResolvedValue(undefined);
  });

  it('queues a job whose payload is only the resume id', async () => {
    await enqueueResumeGeneration({ resumeId: 'resume-1' });

    expect(mocks.queueAdd).toHaveBeenCalledTimes(1);
    expect(mocks.queueAdd.mock.calls[0][1]).toEqual({ resumeId: 'resume-1' });
  });

  it('uses the resume id as the job id so the same resume is not queued twice', async () => {
    await enqueueResumeGeneration({ resumeId: 'resume-1' });

    expect(mocks.queueAdd.mock.calls[0][2]).toMatchObject({
      jobId: 'resume-1',
    });
  });

  it('allows 3 attempts with exponential backoff from 5 seconds', async () => {
    await enqueueResumeGeneration({ resumeId: 'resume-1' });

    expect(mocks.queueAdd.mock.calls[0][2]).toMatchObject({
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
    });
  });

  it('rejects when the queue rejects, for example when Redis is down', async () => {
    mocks.queueAdd.mockRejectedValue(new Error('Stream is not writeable'));

    await expect(
      enqueueResumeGeneration({ resumeId: 'resume-1' }),
    ).rejects.toThrow('Stream is not writeable');
  });
});

describe('generateResume', () => {
  const reportStage = vi.fn();

  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.getResumeByIdForWorker.mockResolvedValue({
      id: 'resume-1',
      status: 'GENERATING',
      userId: 'user-1',
      repositories: [makeRepository(101), makeRepository(202)],
    });
    mocks.getGithubConnection.mockResolvedValue({ id: 'connection-1' });
    mocks.getValidInstallationToken.mockResolvedValue({
      installationAccessToken: 'token-1',
    });
    mocks.analyzeGithubRepositories.mockResolvedValue({
      summaries,
      failedRepoIds: [],
      failedRepoNames: [],
    });
    mocks.storeAnalyses.mockResolvedValue(undefined);
    mocks.getStoredAnalyses.mockResolvedValue([]);
    mocks.updateResumeRepositoriesStatus.mockResolvedValue(undefined);
    mocks.generateResumeContent.mockResolvedValue(content);
    mocks.saveResumeContent.mockResolvedValue(true);
    mocks.markResumeFailed.mockResolvedValue(true);
  });

  describe('when there is nothing to generate', () => {
    it('skips a resume that does not exist', async () => {
      mocks.getResumeByIdForWorker.mockResolvedValue(null);

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).resolves.toBeUndefined();

      expect(mocks.getGithubConnection).not.toHaveBeenCalled();
      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });

    it.each(['READY', 'FAILED'])(
      'skips a resume that is already %s',
      async (status) => {
        mocks.getResumeByIdForWorker.mockResolvedValue({
          id: 'resume-1',
          status,
          userId: 'user-1',
          repositories: [makeRepository(101)],
        });

        await expect(
          generateResume({ resumeId: 'resume-1', reportStage }),
        ).resolves.toBeUndefined();

        expect(mocks.analyzeGithubRepositories).not.toHaveBeenCalled();
        expect(mocks.generateResumeContent).not.toHaveBeenCalled();
        expect(mocks.saveResumeContent).not.toHaveBeenCalled();
        expect(mocks.markResumeFailed).not.toHaveBeenCalled();
      },
    );
  });

  describe('when GitHub access is lost after Analyze', () => {
    it('marks the resume FAILED with GITHUB_CONNECTION_REQUIRED when there is no connection', async () => {
      mocks.getGithubConnection.mockResolvedValue(null);

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).resolves.toBeUndefined();

      expect(mocks.markResumeFailed).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        failureReason: ErrorCode.GITHUB_CONNECTION_REQUIRED,
      });
      expect(mocks.analyzeGithubRepositories).not.toHaveBeenCalled();
      expect(mocks.generateResumeContent).not.toHaveBeenCalled();
    });

    it('marks the resume FAILED with GITHUB_APP_SUSPENDED when the app is suspended', async () => {
      mocks.getValidInstallationToken.mockRejectedValue(
        new AppError('Suspended', ErrorCode.GITHUB_APP_SUSPENDED, 403),
      );

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).resolves.toBeUndefined();

      expect(mocks.markResumeFailed).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        failureReason: ErrorCode.GITHUB_APP_SUSPENDED,
      });
      expect(mocks.analyzeGithubRepositories).not.toHaveBeenCalled();
    });

    it('rethrows any other AppError from the token refresh so the job is retried', async () => {
      const error = new AppError(
        'GitHub is down',
        ErrorCode.SERVICE_UNAVAILABLE,
        503,
      );
      mocks.getValidInstallationToken.mockRejectedValue(error);

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).rejects.toBe(error);

      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });

    it('rethrows an unexpected error from the token refresh so the job is retried', async () => {
      const error = new Error('socket hang up');
      mocks.getValidInstallationToken.mockRejectedValue(error);

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).rejects.toBe(error);

      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });
  });

  describe('repository analysis', () => {
    it('analyzes the source repositories as numbers with the refreshed token', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.analyzeGithubRepositories).toHaveBeenCalledWith({
        clerkUserId: 'user-1',
        repoIds: [101, 202],
        accessToken: 'token-1',
      });
    });

    it('marks the resume FAILED with GITHUB_REPO_ANALYSIS_FAILED when every repository fails', async () => {
      mocks.analyzeGithubRepositories.mockResolvedValue({
        summaries: [],
        failedRepoIds: [101, 202],
        failedRepoNames: ['api', 'web'],
      });

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).resolves.toBeUndefined();

      expect(mocks.markResumeFailed).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        failureReason: ErrorCode.GITHUB_REPO_ANALYSIS_FAILED,
      });
      expect(mocks.generateResumeContent).not.toHaveBeenCalled();
    });

    it('marks the resume FAILED when its only repository fails', async () => {
      mocks.getResumeByIdForWorker.mockResolvedValue({
        id: 'resume-1',
        status: 'GENERATING',
        userId: 'user-1',
        repositories: [makeRepository(101)],
      });
      mocks.analyzeGithubRepositories.mockResolvedValue({
        summaries: [],
        failedRepoIds: [101],
        failedRepoNames: ['api'],
      });

      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.markResumeFailed).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        failureReason: ErrorCode.GITHUB_REPO_ANALYSIS_FAILED,
      });
    });

    it('continues with the repositories that succeeded and marks the failed ones FAILED', async () => {
      mocks.analyzeGithubRepositories.mockResolvedValue({
        summaries: [summaries[0]],
        failedRepoIds: [202],
        failedRepoNames: ['web'],
      });

      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.updateResumeRepositoriesStatus).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        status: 'FAILED',
        githubRepoIds: ['202'],
      });
      expect(mocks.storeAnalyses).toHaveBeenCalledWith({
        userId: 'user-1',
        summaries: [summaries[0]],
      });
      expect(mocks.generateResumeContent).toHaveBeenCalledWith({
        repositories: [summaries[0]],
      });
      expect(mocks.saveResumeContent).toHaveBeenCalledTimes(1);
      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });

    it('marks no repository FAILED when none failed', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      statusUpdates('FAILED').forEach((update) => {
        expect(update.githubRepoIds).toEqual([]);
      });
    });

    it('does not look up stored analyses when no repository is ANALYZED yet', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.getStoredAnalyses).not.toHaveBeenCalled();
      expect(mocks.analyzeGithubRepositories).toHaveBeenCalledTimes(1);
    });

    it('marks the analyzed repositories ANALYZED', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.updateResumeRepositoriesStatus).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        status: 'ANALYZED',
        githubRepoIds: ['101', '202'],
      });
    });

    it('marks only the repositories that were analyzed ANALYZED', async () => {
      mocks.analyzeGithubRepositories.mockResolvedValue({
        summaries: [summaries[0]],
        failedRepoIds: [202],
        failedRepoNames: ['web'],
      });

      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(statusUpdates('ANALYZED')).toEqual([
        { resumeId: 'resume-1', status: 'ANALYZED', githubRepoIds: ['101'] },
      ]);
    });

    it('marks the repositories ANALYZED only after the analyses are stored', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      const analyzedCallIndex =
        mocks.updateResumeRepositoriesStatus.mock.calls.findIndex(
          ([update]) => (update as StatusUpdate).status === 'ANALYZED',
        );
      expect(mocks.storeAnalyses.mock.invocationCallOrder[0]).toBeLessThan(
        mocks.updateResumeRepositoriesStatus.mock.invocationCallOrder[
          analyzedCallIndex
        ],
      );
    });

    it('does not mark any repository ANALYZED when storing the analyses fails', async () => {
      mocks.storeAnalyses.mockRejectedValue(new Error('database unavailable'));

      await generateResume({ resumeId: 'resume-1', reportStage }).catch(
        () => undefined,
      );

      expect(statusUpdates('ANALYZED')).toEqual([]);
    });

    it('rethrows a failure to mark the failed repositories after the analyses were still stored', async () => {
      const error = new Error('database unavailable');
      mocks.updateResumeRepositoriesStatus.mockImplementation(
        async ({ status }: StatusUpdate) => {
          if (status === 'FAILED') throw error;
        },
      );

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).rejects.toBe(error);

      expect(mocks.storeAnalyses).toHaveBeenCalledTimes(1);
      expect(mocks.generateResumeContent).not.toHaveBeenCalled();
    });

    it('rethrows a failure to mark the analyzed repositories and does not call Gemini', async () => {
      const error = new Error('database unavailable');
      mocks.updateResumeRepositoriesStatus.mockImplementation(
        async ({ status }: StatusUpdate) => {
          if (status === 'ANALYZED') throw error;
        },
      );

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).rejects.toBe(error);

      expect(mocks.generateResumeContent).not.toHaveBeenCalled();
    });

    it('rethrows an error from storing the analyses and does not call Gemini', async () => {
      const error = new Error('database unavailable');
      mocks.storeAnalyses.mockRejectedValue(error);

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).rejects.toBe(error);

      expect(mocks.generateResumeContent).not.toHaveBeenCalled();
      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });
  });

  describe('when the resume has stored analyses', () => {
    beforeEach(() => {
      mocks.getResumeByIdForWorker.mockResolvedValue({
        id: 'resume-1',
        status: 'GENERATING',
        userId: 'user-1',
        repositories: [
          makeRepository(101, 'ANALYZED'),
          makeRepository(202, 'ANALYZED'),
        ],
      });
      mocks.getStoredAnalyses.mockResolvedValue(summaries);
    });

    it('loads the stored analyses of the ANALYZED repositories for the same user', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.getStoredAnalyses).toHaveBeenCalledWith({
        userId: 'user-1',
        repoIds: ['101', '202'],
      });
    });

    it('reuses them without analyzing or storing anything', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.analyzeGithubRepositories).not.toHaveBeenCalled();
      expect(mocks.storeAnalyses).not.toHaveBeenCalled();
      expect(mocks.updateResumeRepositoriesStatus).not.toHaveBeenCalled();
    });

    it('reuses only the ANALYZED repositories when another one is FAILED', async () => {
      mocks.getResumeByIdForWorker.mockResolvedValue({
        id: 'resume-1',
        status: 'GENERATING',
        userId: 'user-1',
        repositories: [
          makeRepository(101, 'ANALYZED'),
          makeRepository(202, 'FAILED'),
        ],
      });
      mocks.getStoredAnalyses.mockResolvedValue([summaries[0]]);

      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.getStoredAnalyses).toHaveBeenCalledWith({
        userId: 'user-1',
        repoIds: ['101'],
      });
      expect(mocks.analyzeGithubRepositories).not.toHaveBeenCalled();
      expect(mocks.generateResumeContent).toHaveBeenCalledWith({
        repositories: [summaries[0]],
      });
      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });

    it('does not check the GitHub connection or refresh the token', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.getGithubConnection).not.toHaveBeenCalled();
      expect(mocks.getValidInstallationToken).not.toHaveBeenCalled();
    });

    it('still generates the resume when the GitHub connection is gone', async () => {
      mocks.getGithubConnection.mockResolvedValue(null);

      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
      expect(mocks.saveResumeContent).toHaveBeenCalledTimes(1);
    });

    it('checks the GitHub connection when it has to analyze again', async () => {
      mocks.getStoredAnalyses.mockResolvedValue([summaries[0]]);
      mocks.getGithubConnection.mockResolvedValue(null);

      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.markResumeFailed).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        failureReason: ErrorCode.GITHUB_CONNECTION_REQUIRED,
      });
      expect(mocks.analyzeGithubRepositories).not.toHaveBeenCalled();
    });

    it('gives Gemini the stored analyses and saves what it returns', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.generateResumeContent).toHaveBeenCalledWith({
        repositories: summaries,
      });
      expect(mocks.saveResumeContent).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        userId: 'user-1',
        content,
      });
    });

    it('analyzes the repositories again when a stored analysis is missing', async () => {
      mocks.getStoredAnalyses.mockResolvedValue([summaries[0]]);

      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.analyzeGithubRepositories).toHaveBeenCalledWith({
        clerkUserId: 'user-1',
        repoIds: [101, 202],
        accessToken: 'token-1',
      });
      expect(mocks.storeAnalyses).toHaveBeenCalledTimes(1);
      expect(mocks.generateResumeContent).toHaveBeenCalledWith({
        repositories: summaries,
      });
    });
  });

  describe('when the Gemini step fails', () => {
    it.each([400, 401, 403, 404])(
      'marks the resume FAILED with INTERNAL_ERROR for a Gemini %i instead of retrying the job',
      async (status) => {
        mocks.generateResumeContent.mockRejectedValue(
          new ApiError({ message: 'Rejected', status }),
        );

        await expect(
          generateResume({ resumeId: 'resume-1', reportStage }),
        ).resolves.toBeUndefined();

        expect(mocks.markResumeFailed).toHaveBeenCalledWith({
          resumeId: 'resume-1',
          failureReason: ErrorCode.INTERNAL_ERROR,
        });
        expect(mocks.saveResumeContent).not.toHaveBeenCalled();
      },
    );

    it.each([408, 429, 500, 503, 504])(
      'marks the resume FAILED with SERVICE_UNAVAILABLE for a Gemini %i',
      async (status) => {
        mocks.generateResumeContent.mockRejectedValue(
          new ApiError({ message: 'Try later', status }),
        );

        await expect(
          generateResume({ resumeId: 'resume-1', reportStage }),
        ).resolves.toBeUndefined();

        expect(mocks.markResumeFailed).toHaveBeenCalledWith({
          resumeId: 'resume-1',
          failureReason: ErrorCode.SERVICE_UNAVAILABLE,
        });
        expect(mocks.saveResumeContent).not.toHaveBeenCalled();
      },
    );

    it.each([
      ['a bad reply that is not JSON', new SyntaxError('Unexpected token')],
      ['a network error', new TypeError('fetch failed')],
    ])(
      'marks the resume FAILED with SERVICE_UNAVAILABLE for %s',
      async (_name, error) => {
        mocks.generateResumeContent.mockRejectedValue(error);

        await expect(
          generateResume({ resumeId: 'resume-1', reportStage }),
        ).resolves.toBeUndefined();

        expect(mocks.markResumeFailed).toHaveBeenCalledWith({
          resumeId: 'resume-1',
          failureReason: ErrorCode.SERVICE_UNAVAILABLE,
        });
      },
    );

    it('keeps the stored analyses so a retry does not analyze the repositories again', async () => {
      mocks.generateResumeContent.mockRejectedValue(
        new ApiError({ message: 'Overloaded', status: 503 }),
      );

      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.storeAnalyses).toHaveBeenCalledTimes(1);
    });
  });

  describe('when generation succeeds', () => {
    it('gives Gemini the analyzed repositories and saves what it returns', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.generateResumeContent).toHaveBeenCalledWith({
        repositories: summaries,
      });
      expect(mocks.saveResumeContent).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        userId: 'user-1',
        content,
      });
    });

    it('stores the analyses before it asks Gemini', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.storeAnalyses.mock.invocationCallOrder[0]).toBeLessThan(
        mocks.generateResumeContent.mock.invocationCallOrder[0],
      );
    });

    it('does not mark the resume failed', async () => {
      await generateResume({ resumeId: 'resume-1', reportStage });

      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });

    it('resolves without marking it failed when the resume is no longer GENERATING at save time', async () => {
      mocks.saveResumeContent.mockResolvedValue(false);

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).resolves.toBeUndefined();

      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });

    it('rethrows a save error so the job is retried, without marking the resume failed', async () => {
      const error = new Error('transaction rolled back');
      mocks.saveResumeContent.mockRejectedValue(error);

      await expect(
        generateResume({ resumeId: 'resume-1', reportStage }),
      ).rejects.toBe(error);

      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });

    it("passes the resume's jobDescription to generateResumeContent", async () => {
      // Arrange
      mocks.getResumeByIdForWorker.mockResolvedValue({
        id: 'resume-1',
        status: 'GENERATING',
        userId: 'user-1',
        jobDescription: 'Backend role using Node.js',
        repositories: [makeRepository(101), makeRepository(202)],
      });

      // Act
      await generateResume({ resumeId: 'resume-1', reportStage });

      // Assert
      expect(mocks.generateResumeContent).toHaveBeenCalledWith({
        repositories: summaries,
        jobDescription: 'Backend role using Node.js',
      });
    });
  });
});

describe('failResumeGeneration', () => {
  beforeEach(() => {
    mocks.markResumeFailed.mockReset().mockResolvedValue(true);
  });

  function makePrismaError(code: string) {
    return new Prisma.PrismaClientKnownRequestError('Prisma failed', {
      code,
      clientVersion: 'test',
    });
  }

  it('uses the error code of an AppError as the failure reason', async () => {
    await failResumeGeneration({
      resumeId: 'resume-1',
      error: new AppError('Nope', ErrorCode.GITHUB_APP_SUSPENDED, 403),
    });

    expect(mocks.markResumeFailed).toHaveBeenCalledWith({
      resumeId: 'resume-1',
      failureReason: ErrorCode.GITHUB_APP_SUSPENDED,
    });
  });

  it.each(['P1001', 'P1008', 'P1017', 'P2037'])(
    'uses SERVICE_UNAVAILABLE for the database connection error %s',
    async (code) => {
      await failResumeGeneration({
        resumeId: 'resume-1',
        error: makePrismaError(code),
      });

      expect(mocks.markResumeFailed).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        failureReason: ErrorCode.SERVICE_UNAVAILABLE,
      });
    },
  );

  it('uses INTERNAL_ERROR for a Prisma error that is not a connection error', async () => {
    await failResumeGeneration({
      resumeId: 'resume-1',
      error: makePrismaError('P2002'),
    });

    expect(mocks.markResumeFailed).toHaveBeenCalledWith({
      resumeId: 'resume-1',
      failureReason: ErrorCode.INTERNAL_ERROR,
    });
  });

  it.each([
    ['an Error', new Error('boom')],
    ['a thrown string', 'boom'],
    ['undefined', undefined],
  ])('uses INTERNAL_ERROR for %s', async (_name, error) => {
    await failResumeGeneration({ resumeId: 'resume-1', error });

    expect(mocks.markResumeFailed).toHaveBeenCalledWith({
      resumeId: 'resume-1',
      failureReason: ErrorCode.INTERNAL_ERROR,
    });
  });

  it('never stores the raw error message on the resume', async () => {
    await failResumeGeneration({
      resumeId: 'resume-1',
      error: new Error('password=hunter2 in connection string'),
    });

    expect(JSON.stringify(mocks.markResumeFailed.mock.calls)).not.toContain(
      'hunter2',
    );
  });

  describe('for a GitHub RequestError', () => {
    const repositoriesUrl = 'https://api.github.com/installation/repositories';

    it.each<[string, number, Record<string, string>]>([
      ['a 503, GitHub is failing', 503, {}],
      ['a 429, the rate limit', 429, {}],
      [
        'a 403 that is a rate limit (x-ratelimit-remaining 0)',
        403,
        { 'x-ratelimit-remaining': '0' },
      ],
    ])(
      'uses SERVICE_UNAVAILABLE for %s',
      async (_name, status, responseHeaders) => {
        const error = new RequestError('GitHub failed', status, {
          request: { method: 'GET', url: repositoriesUrl, headers: {} },
          response: {
            status,
            url: repositoriesUrl,
            headers: responseHeaders,
            data: {},
          },
        });

        await failResumeGeneration({ resumeId: 'resume-1', error });

        expect(mocks.markResumeFailed).toHaveBeenCalledWith({
          resumeId: 'resume-1',
          failureReason: ErrorCode.SERVICE_UNAVAILABLE,
        });
      },
    );
  });
});

describe('retryResumeGeneration', () => {
  const input = { resumeId: 'resume-1', userId: 'user-1' };

  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.getResumeIdForUser.mockResolvedValue({ id: 'resume-1' });
    mocks.resetFailedResume.mockResolvedValue(true);
    mocks.queueRemove.mockResolvedValue(1);
    mocks.queueAdd.mockResolvedValue(undefined);
    mocks.markResumeFailed.mockResolvedValue(true);
  });

  describe('when the resume can be retried', () => {
    it('returns the resume id', async () => {
      await expect(retryResumeGeneration(input)).resolves.toEqual({
        id: 'resume-1',
      });
    });

    it('looks up and resets the resume for the same user', async () => {
      await retryResumeGeneration(input);

      expect(mocks.getResumeIdForUser).toHaveBeenCalledWith(input);
      expect(mocks.resetFailedResume).toHaveBeenCalledWith(input);
    });

    it('removes the old job and adds a new one for the resume', async () => {
      await retryResumeGeneration(input);

      expect(mocks.queueRemove).toHaveBeenCalledWith('resume-1');
      expect(mocks.queueAdd).toHaveBeenCalledTimes(1);
      expect(mocks.queueAdd.mock.calls[0][1]).toEqual({ resumeId: 'resume-1' });
    });

    it('resets the resume, then removes the old job, then adds the new one', async () => {
      await retryResumeGeneration(input);

      const resetOrder = mocks.resetFailedResume.mock.invocationCallOrder[0];
      const removeOrder = mocks.queueRemove.mock.invocationCallOrder[0];
      const addOrder = mocks.queueAdd.mock.invocationCallOrder[0];
      expect(resetOrder).toBeLessThan(removeOrder);
      expect(removeOrder).toBeLessThan(addOrder);
    });

    it('does not mark the resume failed', async () => {
      await retryResumeGeneration(input);

      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });
  });

  describe('when the user has no such resume', () => {
    beforeEach(() => {
      mocks.getResumeIdForUser.mockResolvedValue(null);
    });

    it('throws a 404 NOT_FOUND', async () => {
      await expect(retryResumeGeneration(input)).rejects.toMatchObject({
        errorCode: ErrorCode.NOT_FOUND,
        statusCode: 404,
      });
    });

    it('changes nothing', async () => {
      await retryResumeGeneration(input).catch(() => undefined);

      expect(mocks.resetFailedResume).not.toHaveBeenCalled();
      expect(mocks.queueRemove).not.toHaveBeenCalled();
      expect(mocks.queueAdd).not.toHaveBeenCalled();
    });
  });

  describe('when the resume is not in a retryable state', () => {
    beforeEach(() => {
      mocks.resetFailedResume.mockResolvedValue(false);
    });

    it('throws a 409 RESUME_NOT_RETRYABLE', async () => {
      await expect(retryResumeGeneration(input)).rejects.toMatchObject({
        errorCode: ErrorCode.RESUME_NOT_RETRYABLE,
        statusCode: 409,
      });
    });

    it('does not touch the queue or mark the resume failed', async () => {
      await retryResumeGeneration(input).catch(() => undefined);

      expect(mocks.queueRemove).not.toHaveBeenCalled();
      expect(mocks.queueAdd).not.toHaveBeenCalled();
      expect(mocks.markResumeFailed).not.toHaveBeenCalled();
    });
  });

  describe.each([
    ['removing the old job', () => mocks.queueRemove],
    ['adding the new job', () => mocks.queueAdd],
  ])('when %s fails', (_name, getFailingMock) => {
    beforeEach(() => {
      getFailingMock().mockRejectedValue(new Error('Stream is not writeable'));
    });

    it('throws a 503 SERVICE_UNAVAILABLE', async () => {
      await expect(retryResumeGeneration(input)).rejects.toMatchObject({
        errorCode: ErrorCode.SERVICE_UNAVAILABLE,
        statusCode: 503,
      });
    });

    it('marks the resume failed again with SERVICE_UNAVAILABLE', async () => {
      await retryResumeGeneration(input).catch(() => undefined);

      expect(mocks.markResumeFailed).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        failureReason: ErrorCode.SERVICE_UNAVAILABLE,
      });
    });
  });

  it('does not add a new job when removing the old one fails', async () => {
    mocks.queueRemove.mockRejectedValue(new Error('Stream is not writeable'));

    await retryResumeGeneration(input).catch(() => undefined);

    expect(mocks.queueAdd).not.toHaveBeenCalled();
  });
});
