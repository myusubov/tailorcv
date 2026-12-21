import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

import { clerkMiddleware } from '@clerk/express';
import { v1Router } from './routes';
import { env } from './config/env';
import { errorHandler } from './middleware/error';
import { AppError } from './utils/AppError';
import { openStreams } from './utils/sse';
import { ErrorCode } from 'shared';
import { logger, requestLogger } from './lib/logger';
import { prisma } from './lib/prisma';
import { redisClient } from './lib/redis';
import { jsonParser, urlencodedParser } from './middleware/bodyParser';
import { createQueueBoardRouter, QUEUE_BOARD_PATH } from './lib/queue-board';

dotenv.config();

const app = express();
// Trust first proxy (Fly.io load balancer) so X-Forwarded-For is used for client IP
app.set('trust proxy', 1);
const PORT = env.PORT;

// Middleware
app.use(cors());
app.use(jsonParser);
app.use(urlencodedParser);
app.use(clerkMiddleware());
app.use(requestLogger);

// The board shows job data and has no login, so it is mounted in development only.
if (env.NODE_ENV === 'development') {
  app.use(QUEUE_BOARD_PATH, createQueueBoardRouter());
}

// Routes
app.use('/api/v1', v1Router);

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    message: 'TailorCV Backend API',
    version: '0.1.0',
    // endpoints: {
    //   health: '/health',
    // },
  });
});

// 404 handler
app.use((req, res, next) => {
  next(
    new AppError(`Cannot ${req.method} ${req.path}`, ErrorCode.NOT_FOUND, 404),
  );
});

// Global Error Handler
app.use(errorHandler);

const server = app.listen(PORT, () => {
  logger.info({ port: PORT }, 'Backend server listening');
});

// Graceful shutdown handler
const gracefulShutdown = async (signal: string) => {
  logger.info(
    { signal },
    'Received shutdown signal, starting graceful shutdown...',
  );

  // Stop accepting new connections
  server.close(async (err) => {
    if (err) {
      logger.error({ err }, 'Error during server shutdown');
      process.exit(1);
    }

    logger.info('HTTP server closed, cleaning up resources...');

    try {
      // Disconnect Prisma
      await prisma.$disconnect();
      logger.info('Prisma disconnected');

      await redisClient.quit();
      logger.info('Redis client disconnected');

      logger.info('Graceful shutdown completed');
      process.exit(0);
    } catch (error) {
      logger.error({ err: error }, 'Error during resource cleanup');
      process.exit(1);
    }
  });

  // Resume streams never end on their own, so server.close would wait for them.
  for (const res of openStreams) res.end();

  // Force shutdown after 30 seconds if graceful shutdown fails
  setTimeout(() => {
    logger.error('Graceful shutdown timeout, forcing exit');
    process.exit(1);
  }, 30000);
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
