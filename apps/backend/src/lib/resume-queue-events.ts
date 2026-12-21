import { QueueEvents } from 'bullmq';
import { logger } from './logger';
import { createRedisConnection, RESUME_GENERATION_QUEUE } from './queue-config';

/**
 * Listens to the resume generation queue's events for the whole API. Every
 * open resume stream adds its own listener here instead of opening a Redis
 * connection of its own.
 */
export const resumeGenerationQueueEvents = new QueueEvents(
  RESUME_GENERATION_QUEUE,
  // QueueEvents blocks on Redis while it waits, and BullMQ requires null for that.
  { connection: createRedisConnection({ maxRetriesPerRequest: null }) },
);

// One listener per open page, so Node's default warning at 10 would be a false alarm.
resumeGenerationQueueEvents.setMaxListeners(0);

resumeGenerationQueueEvents.on('error', (err) => {
  logger.error({ err }, 'Resume generation queue events error');
});
