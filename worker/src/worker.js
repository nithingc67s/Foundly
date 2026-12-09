import http from 'http';
import cron from 'node-cron';
import { connectDatabase, disconnectDatabase, getDatabaseHealth } from '../../server/src/config/database.js';
import { logger } from '../../server/src/config/logger.js';
import { runArchiveExpiredReportsJob } from '../../server/src/jobs/archiveReports.job.js';
import { runCleanupAbandonedUploadsJob } from '../../server/src/jobs/cleanupUploads.job.js';

const WORKER_HEALTH_PORT = Number.parseInt(process.env.WORKER_HEALTH_PORT || '8081', 10);

async function startWorker() {
  await connectDatabase();

  const archiveTask = cron.schedule('0 */6 * * *', async () => {
    await runArchiveExpiredReportsJob();
  });

  const cleanupTask = cron.schedule('30 * * * *', async () => {
    await runCleanupAbandonedUploadsJob();
  });

  const healthServer = http.createServer((req, res) => {
    if (req.url === '/health') {
      const db = getDatabaseHealth();
      const ok = db.readyState === 1;
      res.writeHead(ok ? 200 : 503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ status: ok ? 'healthy' : 'degraded', database: db.status }));
      return;
    }
    res.writeHead(404);
    res.end();
  });

  healthServer.listen(WORKER_HEALTH_PORT, '0.0.0.0', () => {
    logger.info('Foundly background worker active', { healthPort: WORKER_HEALTH_PORT });
  });

  // Run one initial cycle safely using distributed lock
  await runArchiveExpiredReportsJob().catch((err) =>
    logger.warn('Initial archive sweep warning', { error: err.message })
  );
  await runCleanupAbandonedUploadsJob().catch((err) =>
    logger.warn('Initial cleanup sweep warning', { error: err.message })
  );

  const shutdown = async (signal) => {
    logger.info('Shutting down Foundly worker gracefully', { signal });
    archiveTask.stop();
    cleanupTask.stop();
    healthServer.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 15000).unref();
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

startWorker().catch((err) => {
  logger.error('Worker startup failed', { error: err.message });
  process.exit(1);
});
