import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import cron from 'node-cron';
import { connectDatabase, disconnectDatabase } from './server/src/config/database.js';
import { env } from './server/src/config/env.js';
import { logger } from './server/src/config/logger.js';
import { createApiApp } from './server/src/app.js';
import { errorMiddleware } from './server/src/middleware/error.middleware.js';
import { seedInitialDataIfEmpty } from './server/src/scripts/seed.js';
import { runArchiveExpiredReportsJob } from './server/src/jobs/archiveReports.job.js';
import { runCleanupAbandonedUploadsJob } from './server/src/jobs/cleanupUploads.job.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startUnifiedServer() {
  await connectDatabase();
  await seedInitialDataIfEmpty();

  const app = createApiApp();
  const distDir = path.resolve(__dirname, 'dist');

  if (!env.isProduction || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      return res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.use(errorMiddleware);

  const archiveTask = cron.schedule('0 */6 * * *', () => {
    runArchiveExpiredReportsJob().catch((err) =>
      logger.error('Scheduled archive job error', { error: err.message })
    );
  });

  const cleanupTask = cron.schedule('30 * * * *', () => {
    runCleanupAbandonedUploadsJob().catch((err) =>
      logger.error('Scheduled upload cleanup job error', { error: err.message })
    );
  });

  const port = env.port || 3000;
  const server = app.listen(port, '0.0.0.0', () => {
    logger.info(`Foundly application listening on http://0.0.0.0:${port}`);
  });

  const shutdown = async (signal) => {
    logger.info('Graceful shutdown initiated', { signal });
    archiveTask.stop();
    cleanupTask.stop();
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 15000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startUnifiedServer().catch((err) => {
  logger.error('Failed to start Foundly unified server', { error: err.message });
  process.exit(1);
});
