import winston from 'winston';
import { env } from './env.js';

const { combine, timestamp, json, errors, colorize, printf } = winston.format;

const devFormat = printf(({ level, message, timestamp: ts, requestId, ...meta }) => {
  const rid = requestId ? ` [${requestId}]` : '';
  const extra = Object.keys(meta).length > 0 ? ` ${JSON.stringify(meta)}` : '';
  return `${ts} ${level}${rid}: ${message}${extra}`;
});

export const logger = winston.createLogger({
  level: env.isTest ? 'error' : env.isProduction ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }),
    timestamp(),
    env.isProduction ? json() : combine(colorize(), devFormat)
  ),
  defaultMeta: { service: 'foundly-api' },
  transports: [new winston.transports.Console()],
});
