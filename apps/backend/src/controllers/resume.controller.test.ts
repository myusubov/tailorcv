import type { Request, Response } from 'express';
import { ErrorCode } from 'shared';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { ClerkLocals } from '../types/locals';

const mocks = vi.hoisted(() => ({
  getResumeIdForUser: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
  getResumeStatusForUser: vi.fn(),
  getResumeGenerationProgress: vi.fn(),
  loggerError: vi.fn(),
  loggerWarn: vi.fn(),
}));

// The real modules reach for the database and Redis as soon as they are imported.
vi.mock('../services/resume.service', () => ({
  getResumeIdForUser: mocks.getResumeIdForUser,
  getResumeStatusForUser: mocks.getResumeStatusForUser,
}));
vi.mock('../services/resume-generation.service', () => ({
  getResumeGenerationProgress: mocks.getResumeGenerationProgress,
}));
vi.mock('../lib/resume-queue-events', () => ({
  resumeGenerationQueueEvents: { on: mocks.on, off: mocks.off },
}));
vi.mock('../lib/logger', () => ({
  logger: { error: mocks.loggerError, warn: mocks.loggerWarn },
}));

import { streamResumeController } from './resume.controller';

function makeContext() {
  const writeHead = vi.fn();
  const write = vi.fn();
  const end = vi.fn();
  const next = vi.fn();
  const req = { params: { id: 'resume-1' } } as unknown as Request;
  const res = {
    locals: { clerkUserId: 'user-1' },
    writeHead,
    write,
    end,
    on: vi.fn(),
  } as unknown as Response<unknown, ClerkLocals>;

  return { req, res, next, writeHead, write, end };
}

// The controller registers 'progress' first and 'completed' second.
function getListeners() {
  return {
    onProgress: mocks.on.mock.calls[0][1],
    onCompleted: mocks.on.mock.calls[1][1],
  };
}

describe('streamResumeController', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.getResumeIdForUser.mockResolvedValue({ id: 'resume-1' });
    mocks.getResumeGenerationProgress.mockResolvedValue(null);
  });

  describe("when the resume is not the user's", () => {
    it('answers 404 "Resume not found"', async () => {
      const { req, res, next } = makeContext();

      mocks.getResumeIdForUser.mockResolvedValue(null);

      await streamResumeController(req, res, next);

      expect(mocks.getResumeIdForUser).toHaveBeenCalledWith({
        resumeId: 'resume-1',
        userId: 'user-1',
      });
      expect(next).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Resume not found',
          errorCode: ErrorCode.NOT_FOUND,
          statusCode: 404,
        }),
      );
    });
    it('never opens the stream', async () => {
      const { req, res, next, writeHead } = makeContext();

      mocks.getResumeIdForUser.mockResolvedValue(null);

      await streamResumeController(req, res, next);

      expect(writeHead).not.toHaveBeenCalled();
    });
    it('never starts listening to the queue', async () => {
      const { req, res, next } = makeContext();

      mocks.getResumeIdForUser.mockResolvedValue(null);

      await streamResumeController(req, res, next);

      expect(mocks.on).not.toHaveBeenCalled();
    });
  });

  describe("when the resume is the user's", () => {
    it('opens the stream with status 200', async () => {
      const { req, res, next, writeHead } = makeContext();

      await streamResumeController(req, res, next);

      expect(writeHead).toHaveBeenCalledWith(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
    });
    it('starts listening for progress from the queue', async () => {
      const { req, res, next } = makeContext();

      await streamResumeController(req, res, next);

      expect(mocks.on).toHaveBeenCalledWith('progress', expect.any(Function));
    });
  });

  describe('when the queue reports progress', () => {
    it('forwards it to the page when it is for this resume', async () => {
      const { req, res, next, write } = makeContext();

      await streamResumeController(req, res, next);

      const { onProgress } = getListeners();

      onProgress({ jobId: 'resume-1', data: { stage: 'reading' } });

      expect(write).toHaveBeenCalledWith('data: {"stage":"reading"}\n\n');
    });
    it('ignores it when it is for another resume', async () => {
      const { req, res, next, write } = makeContext();

      await streamResumeController(req, res, next);

      const { onProgress } = getListeners();

      write.mockClear();

      onProgress({ jobId: 'resume-2', data: { stage: 'reading' } });

      expect(write).not.toHaveBeenCalled();
    });
  });

  describe('when the page closes before the stream opens', () => {
    it('does not open the stream', async () => {
      const { req, res, next, writeHead } = makeContext();

      res.destroyed = true;

      await streamResumeController(req, res, next);

      expect(writeHead).not.toHaveBeenCalled();
    });
    it('does not start listening to the queue', async () => {
      const { req, res, next } = makeContext();

      res.destroyed = true;

      await streamResumeController(req, res, next);

      expect(mocks.on).not.toHaveBeenCalled();
    });
  });

  describe('the first message after connecting', () => {
    it('starts listening before asking the database, so no update is missed', async () => {
      const { req, res, next } = makeContext();

      await streamResumeController(req, res, next);

      const attached = mocks.on.mock.invocationCallOrder;

      const [statusRead] =
        mocks.getResumeStatusForUser.mock.invocationCallOrder;
      const [stageRead] =
        mocks.getResumeGenerationProgress.mock.invocationCallOrder;

      expect(attached).toHaveLength(2);
      expect(Math.max(...attached)).toBeLessThan(
        Math.min(statusRead, stageRead),
      );
    });
    it('sends the current status, stage and reusedAnalysis', async () => {
      const { req, res, next, write } = makeContext();

      mocks.getResumeStatusForUser.mockResolvedValue({ status: 'GENERATING' });
      mocks.getResumeGenerationProgress.mockResolvedValue({
        status: 'GENERATING',
        stage: 'writing',
        reusedAnalysis: true,
      });

      await streamResumeController(req, res, next);

      expect(write).toHaveBeenCalledWith(
        'data: {"status":"GENERATING","stage":"writing","reusedAnalysis":true}\n\n',
      );
    });
    it('sends a null stage when there is no stage yet', async () => {
      const { req, res, next, write } = makeContext();

      mocks.getResumeStatusForUser.mockResolvedValue({ status: 'GENERATING' });
      mocks.getResumeGenerationProgress.mockResolvedValue(null);

      await streamResumeController(req, res, next);

      expect(write).toHaveBeenCalledWith(
        'data: {"status":"GENERATING","stage":null,"reusedAnalysis":null}\n\n',
      );
    });
  });

  describe('when the status cannot be read on connect', () => {
    it('logs the error', async () => {
      const { req, res, next } = makeContext();
      const error = new Error('database down');

      mocks.getResumeStatusForUser.mockRejectedValue(error);

      await streamResumeController(req, res, next);

      expect(mocks.loggerError).toHaveBeenCalledWith(
        { err: error, resumeId: 'resume-1' },
        'Failed to read resume status for stream',
      );
    });
    it('closes the stream without sending anything', async () => {
      const { req, res, next, write, end } = makeContext();

      mocks.getResumeStatusForUser.mockRejectedValue(
        new Error('database down'),
      );

      await streamResumeController(req, res, next);

      expect(end).toHaveBeenCalledOnce();
      expect(write).not.toHaveBeenCalled();
    });
  });

  describe('when the stage cannot be read', () => {
    it('logs a warning', async () => {
      const { req, res, next } = makeContext();
      const error = new Error('redis down');

      mocks.getResumeStatusForUser.mockResolvedValue({ status: 'GENERATING' });
      mocks.getResumeGenerationProgress.mockRejectedValue(error);

      await streamResumeController(req, res, next);

      expect(mocks.loggerWarn).toHaveBeenCalledWith(
        { err: error, resumeId: 'resume-1' },
        'Failed to read resume stage for stream',
      );
    });
    it('sends the status and a null stage', async () => {
      const { req, res, next, write } = makeContext();

      mocks.getResumeStatusForUser.mockResolvedValue({ status: 'GENERATING' });
      mocks.getResumeGenerationProgress.mockRejectedValue(
        new Error('redis down'),
      );

      await streamResumeController(req, res, next);

      expect(write).toHaveBeenCalledWith(
        'data: {"status":"GENERATING","stage":null,"reusedAnalysis":null}\n\n',
      );
    });
    it('keeps the stream open', async () => {
      const { req, res, next, end } = makeContext();

      mocks.getResumeStatusForUser.mockResolvedValue({ status: 'GENERATING' });
      mocks.getResumeGenerationProgress.mockRejectedValue(
        new Error('redis down'),
      );

      await streamResumeController(req, res, next);

      expect(end).not.toHaveBeenCalled();
    });
  });

  describe('when the queue reports the job completed', () => {
    it('sends the new status from the database', async () => {
      const { req, res, next, write } = makeContext();

      mocks.getResumeStatusForUser
        .mockResolvedValueOnce({ status: 'GENERATING' }) // the read on connect
        .mockResolvedValueOnce({ status: 'READY' }); // the read inside onCompleted

      await streamResumeController(req, res, next);

      const { onCompleted } = getListeners();
      await onCompleted({ jobId: 'resume-1' });

      expect(write).toHaveBeenLastCalledWith(
        'data: {"status":"READY","stage":null,"reusedAnalysis":null}\n\n',
      );
    });
    it('ignores it when it is for another resume', async () => {
      const { req, res, next, write } = makeContext();

      await streamResumeController(req, res, next);
      write.mockClear(); // forget the message sent on connect

      const { onCompleted } = getListeners();
      await onCompleted({ jobId: 'resume-2' });

      expect(write).not.toHaveBeenCalled();
    });
    it('logs the error and closes the stream when the status cannot be read', async () => {
      const { req, res, next, end } = makeContext();
      const error = new Error('database down');

      mocks.getResumeStatusForUser
        .mockResolvedValueOnce({ status: 'GENERATING' }) // the read on connect
        .mockRejectedValueOnce(error); // the read inside onCompleted

      await streamResumeController(req, res, next);

      const { onCompleted } = getListeners();
      await onCompleted({ jobId: 'resume-1' });

      expect(mocks.loggerError).toHaveBeenCalledWith(
        { err: error, resumeId: 'resume-1' },
        'Failed to read resume status for stream',
      );
      expect(end).toHaveBeenCalled();
    });
  });

  describe('when the job completes while the first reads are pending', () => {
    it('does not send the connect message after the final status', async () => {
      const { req, res, next, write } = makeContext();
      let resolveConnectRead: (value: { status: string }) => void = () => {};

      mocks.getResumeStatusForUser
        .mockReturnValueOnce(
          new Promise<{ status: string }>((resolve) => {
            resolveConnectRead = resolve;
          }),
        ) // the read on connect, still pending
        .mockResolvedValueOnce({ status: 'READY' }); // the read inside onCompleted

      const controllerDone = streamResumeController(req, res, next);
      await vi.waitFor(() => expect(mocks.on).toHaveBeenCalledTimes(2));

      const { onCompleted } = getListeners();
      await onCompleted({ jobId: 'resume-1' });

      resolveConnectRead({ status: 'GENERATING' });
      await controllerDone;

      expect(write).toHaveBeenCalledTimes(1);
      expect(write).toHaveBeenCalledWith(
        'data: {"status":"READY","stage":null,"reusedAnalysis":null}\n\n',
      );
    });
    it.todo('does not end the stream when the pending status read then fails');
  });

  describe('when progress arrives while the first reads are pending', () => {
    it('does not send the connect message after the progress', async () => {
      const { req, res, next, write } = makeContext();
      let resolveConnectRead: (value: { status: string }) => void = () => {};

      mocks.getResumeStatusForUser.mockReturnValueOnce(
        new Promise<{ status: string }>((resolve) => {
          resolveConnectRead = resolve;
        }),
      ); // the read on connect, still pending

      const controllerDone = streamResumeController(req, res, next);
      await vi.waitFor(() => expect(mocks.on).toHaveBeenCalledTimes(2));

      const { onProgress } = getListeners();
      onProgress({ jobId: 'resume-1', data: { stage: 'writing' } });

      resolveConnectRead({ status: 'GENERATING' });
      await controllerDone;

      expect(write).toHaveBeenCalledTimes(1);
      expect(write).toHaveBeenCalledWith('data: {"stage":"writing"}\n\n');
    });
    it('still sends the connect message when the progress is for another resume', async () => {
      const { req, res, next, write } = makeContext();
      let resolveConnectRead: (value: { status: string }) => void = () => {};

      mocks.getResumeStatusForUser.mockReturnValueOnce(
        new Promise<{ status: string }>((resolve) => {
          resolveConnectRead = resolve;
        }),
      ); // the read on connect, still pending

      const controllerDone = streamResumeController(req, res, next);
      await vi.waitFor(() => expect(mocks.on).toHaveBeenCalledTimes(2));

      const { onProgress } = getListeners();
      onProgress({ jobId: 'resume-2', data: { stage: 'writing' } });

      resolveConnectRead({ status: 'GENERATING' });
      await controllerDone;

      expect(write).toHaveBeenCalledTimes(1);
      expect(write).toHaveBeenCalledWith(
        'data: {"status":"GENERATING","stage":null,"reusedAnalysis":null}\n\n',
      );
    });
  });

  describe('when the job completes after the connect message was sent', () => {
    it('sends the connect message first and the final status after it', async () => {
      const { req, res, next, write } = makeContext();

      mocks.getResumeStatusForUser
        .mockResolvedValueOnce({ status: 'GENERATING' }) // the read on connect
        .mockResolvedValueOnce({ status: 'READY' }); // the read inside onCompleted

      await streamResumeController(req, res, next);

      expect(write).toHaveBeenNthCalledWith(
        1,
        'data: {"status":"GENERATING","stage":null,"reusedAnalysis":null}\n\n',
      );

      const { onCompleted } = getListeners();
      await onCompleted({ jobId: 'resume-1' });

      expect(write).toHaveBeenNthCalledWith(
        2,
        'data: {"status":"READY","stage":null,"reusedAnalysis":null}\n\n',
      );
    });
  });

  describe('when the completed job belongs to another resume', () => {
    it.todo('still sends the connect message');
  });

  describe('when the status read in onCompleted fails while the first reads are pending', () => {
    it.todo('does not write the connect message after ending the response');
  });

  describe('when the page closes the stream', () => {
    it('stops listening to the queue', async () => {
      const { req, res, next } = makeContext();

      await streamResumeController(req, res, next);

      expect(res.on).toHaveBeenCalledWith('close', expect.any(Function));

      // calls[0] is the close handler that openSseStream registers.
      const onClose = vi.mocked(res.on).mock.calls[1][1];
      onClose();

      const { onProgress, onCompleted } = getListeners();
      expect(mocks.off).toHaveBeenCalledWith('progress', onProgress);
      expect(mocks.off).toHaveBeenCalledWith('completed', onCompleted);
    });
  });
});
