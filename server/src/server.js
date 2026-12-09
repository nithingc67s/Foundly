import { connectDatabase, disconnectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { createApiApp } from './app.js';
import { errorMiddleware } from './middleware/error.middleware.js';
import { seedInitialDataIfEmpty } from './scripts/seed.js';

async function startStandaloneBackend() {
  await connectDatabase();
  if (!env.isProduction) {
    await seedInitialDataIfEmpty();
  }

  const app = createApiApp();
  app.use((req, res) => {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: `Endpoint ${req.method} ${req.originalUrl} not found`,
        requestId: req.requestId,
      },
    });
  });
  app.use(errorMiddleware);

  const server = app.listen(env.port, '0.0.0.0', () => {
    logger.info('Foundly standalone API server listening', { port: env.port });
  });

  const shutdown = async (signal) => {
    logger.info('Received shutdown signal, closing API server gracefully', { signal });
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 15000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startStandaloneBackend().catch((err) => {
  logger.error('Failed to start standalone API server', { error: err.message });
  process.exit(1);
});
