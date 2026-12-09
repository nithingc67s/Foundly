import express from 'express';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { getDatabaseHealth } from './config/database.js';
import { metricsRegistry } from './config/metrics.js';
import { openApiSpec } from './config/swagger.js';
import { requestIdMiddleware } from './middleware/requestId.middleware.js';
import {
  createCorsMiddleware,
  helmetMiddleware,
  metricsAuthGuard,
  metricsObserverMiddleware,
  sanitizeInputMiddleware,
} from './middleware/security.middleware.js';
import { publicApiLimiter } from './middleware/rateLimit.middleware.js';
import { errorMiddleware, notFoundMiddleware } from './middleware/error.middleware.js';
import { getUploadsBaseDir } from './services/storage.service.js';
import { itemsRouter } from './modules/items/item.routes.js';
import { claimsRouter } from './modules/claims/claim.routes.js';
import { trackingRouter } from './modules/tracking/tracking.routes.js';
import { locationsRouter } from './modules/locations/location.routes.js';
import { analyticsRouter } from './modules/analytics/analytics.routes.js';
import { adminRouter } from './modules/moderation/moderation.routes.js';

export function createApiApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  app.use(requestIdMiddleware);
  app.use(helmetMiddleware);
  app.use(createCorsMiddleware());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));
  app.use(cookieParser());
  app.use(sanitizeInputMiddleware);
  app.use(metricsObserverMiddleware);

  app.use(
    '/uploads',
    express.static(getUploadsBaseDir(), {
      dotfiles: 'deny',
      index: false,
      setHeaders: (res) => {
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=86400');
      },
    })
  );

  const apiV1 = express.Router();
  apiV1.use(publicApiLimiter);

  apiV1.get('/health', (_req, res) => {
    const db = getDatabaseHealth();
    const healthy = db.readyState === 1;
    res.status(healthy ? 200 : 503).json({
      success: healthy,
      data: {
        status: healthy ? 'healthy' : 'degraded',
        database: db.status,
        uptimeSeconds: Math.round(process.uptime()),
        timestamp: new Date().toISOString(),
      },
    });
  });

  apiV1.get('/metrics', metricsAuthGuard, async (_req, res, next) => {
    try {
      res.set('Content-Type', metricsRegistry.contentType);
      res.end(await metricsRegistry.metrics());
    } catch (err) {
      next(err);
    }
  });

  apiV1.get('/openapi.json', (_req, res) => {
    res.json(openApiSpec);
  });
  apiV1.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

  apiV1.use('/items/:reference/claims', claimsRouter);
  apiV1.use('/items', itemsRouter);
  apiV1.use('/tracking', trackingRouter);
  apiV1.use('/locations', locationsRouter);
  apiV1.use('/analytics', analyticsRouter);
  apiV1.use('/admin', adminRouter);

  app.use('/api/v1', apiV1);
  app.use('/api', notFoundMiddleware);
  app.use(errorMiddleware);

  return app;
}
