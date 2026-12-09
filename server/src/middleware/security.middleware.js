import cors from 'cors';
import helmet from 'helmet';
import { env } from '../config/env.js';
import { httpRequestDurationSeconds, httpRequestsTotal } from '../config/metrics.js';
import { AppError } from '../utils/AppError.js';

export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
      connectSrc: ["'self'", 'https:'],
      objectSrc: ["'none'"],
      frameAncestors: ["'self'", 'https://aistudio.google.com', 'https://*.google.com'],
    },
  },
  crossOriginEmbedderPolicy: false,
  frameguard: false,
});

export function createCorsMiddleware() {
  return cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (env.corsOrigins.includes(origin) || origin === env.appUrl) {
        return callback(null, true);
      }
      if (!env.isProduction) {
        return callback(null, true);
      }
      return callback(new AppError('CORS origin not allowed', 403, 'CORS_FORBIDDEN'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id', 'X-Requested-With'],
  });
}

function stripUnsafeMongoOperators(value) {
  if (Array.isArray(value)) {
    return value.map((item) => stripUnsafeMongoOperators(item));
  }
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = stripUnsafeMongoOperators(val);
    }
    return clean;
  }
  if (typeof value === 'string') {
    return value.replace(/\0/g, '').trim();
  }
  return value;
}

export function sanitizeInputMiddleware(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = stripUnsafeMongoOperators(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanedQuery = stripUnsafeMongoOperators(req.query);
    for (const key of Object.keys(req.query)) {
      delete req.query[key];
    }
    Object.assign(req.query, cleanedQuery);
  }
  if (req.params && typeof req.params === 'object') {
    const cleanedParams = stripUnsafeMongoOperators(req.params);
    Object.assign(req.params, cleanedParams);
  }
  next();
}

export function metricsObserverMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    const elapsedSeconds = Number(process.hrtime.bigint() - start) / 1e9;
    const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : req.path;
    const statusCode = String(res.statusCode);
    httpRequestsTotal.inc({ method: req.method, route, status_code: statusCode });
    httpRequestDurationSeconds.observe({ method: req.method, route, status_code: statusCode }, elapsedSeconds);
  });
  next();
}

export function metricsAuthGuard(req, _res, next) {
  if (!env.metricsAuthToken) {
    if (env.isProduction) {
      return next(new AppError('Metrics endpoint requires METRICS_AUTH_TOKEN in production', 403, 'METRICS_FORBIDDEN'));
    }
    return next();
  }
  const auth = req.headers.authorization || '';
  if (auth !== `Bearer ${env.metricsAuthToken}`) {
    return next(new AppError('Unauthorized metrics access', 401, 'UNAUTHORIZED'));
  }
  return next();
}
