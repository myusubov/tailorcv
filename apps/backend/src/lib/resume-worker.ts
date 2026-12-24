import { Worker, type Job } from 'bullmq';
import { logger } from './logger';
import type {
  ResumeGenerationJobData,
  ResumeStreamMessage,
} from '../types/resume';
import { createRedisConnection, RESUME_GENERATION_QUEUE } from './queue-config';
import {
  failResumeGeneration,
  generateResume,
} from '../services/resume-generation.service';

// BullMQ throws if a Worker's connection does not use null here.
const connection = createRedisConnection({ maxRetriesPerRequest: null });

export const resumeGenerationWorker = new Worker<ResumeGenerationJobData>(
  RESUME_GENERATION_QUEUE,
  async (job) =>
    generateResume({
      resumeId: job.data.resumeId,
      reportStage: async ({ stage, reusedAnalysis }) => {
        try {
          await job.updateProgress({
            status: 'GENERATING',
            stage,
            reusedAnalysis,
          } satisfies ResumeStreamMessage);
        } catch (err) {
          logger.warn(
            { err, resumeId: job.data.resumeId, stage },
            'Failed to update progress for resume generation job',
          );
        }
      },
    }),
  { connection },
);

resumeGenerationWorker.on('error', (err) => {
  logger.error({ err }, 'Resume generation worker error');
});

// BullMQ does not wait for 'failed' listeners when closing, so shutdown waits on these.
const pendingFailures = new Set<Promise<void>>();

// BullMQ emits 'failed' after every attempt, so only the last one marks the resume.
async function handleFailedJob(
  job: Job<ResumeGenerationJobData> | undefined,
  err: Error,
) {
  if (!job || job.attemptsMade < (job.opts.attempts ?? 1)) return;

  const { resumeId } = job.data;
  logger.error(
    { err, resumeId },
    'Resume generation failed after all attempts',
  );

  try {
    await failResumeGeneration({ resumeId, error: err });
  } catch (markError) {
    logger.error(
      { err: markError, resumeId },
      'Could not mark resume as failed',
    );
    return;
  }

  // BullMQ's own 'failed' event fired before FAILED was saved, so open
  // streams are told through progress instead.
  try {
    await job.updateProgress({
      status: 'FAILED',
      stage: null,
      reusedAnalysis: null,
    } satisfies ResumeStreamMessage);
  } catch (progressError) {
    logger.warn(
      { err: progressError, resumeId },
      'Failed to update progress after marking resume as failed',
    );
  }
}

resumeGenerationWorker.on('failed', (job, err) => {
  const pending = handleFailedJob(job, err).finally(() =>
    pendingFailures.delete(pending),
  );
  pendingFailures.add(pending);
});

const shutdown = async (signal: string) => {
  logger.info({ signal }, 'Closing resume generation worker');
  try {
    // pause() waits for active jobs but keeps Redis open for their last progress message.
    await resumeGenerationWorker.pause();
    await Promise.allSettled(pendingFailures);
    await resumeGenerationWorker.close();
    process.exit(0);
  } catch (err) {
    logger.error({ err }, 'Error closing resume generation worker');
    process.exit(1);
  }
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught exception in worker');
  process.exit(1);
});
process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'Unhandled rejection in worker');
  process.exit(1);
});
