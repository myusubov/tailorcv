import Redis from 'ioredis';
import { env } from '../config/env';
import { logger } from './logger';

export const redisClient = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
  retryStrategy(times) {
    const delay = Math.min(times * 50, 2000);
    return delay;
  },
  lazyConnect: true,
});

redisClient
  .connect()
  .then(() => {
    logger.info('Redis client connected successfully');
  })
  .catch((error) => {
    logger.error({ err: error }, 'Failed to connect to Redis');
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('Disconnecting Redis client...');
  await redisClient.quit();
});

process.on('SIGINT', async () => {
  logger.info('Disconnecting Redis client...');
  await redisClient.quit();
});
