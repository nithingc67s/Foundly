import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeFallbackSecret = crypto.randomBytes(32).toString('hex');
const runtimeFallbackEncryptionKey = crypto.randomBytes(32).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  isTest: process.env.NODE_ENV === 'test' || Boolean(process.env.JEST_WORKER_ID),
  port: Number.parseInt(process.env.PORT || '3000', 10),
  appUrl: process.env.APP_URL || 'http://localhost:3000',
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  encryptionKeyHex: (process.env.ENCRYPTION_KEY || '').trim() || runtimeFallbackEncryptionKey,
  adminPasscode: (process.env.ADMIN_PASSCODE || '').trim(),
  adminSessionSecret: (process.env.ADMIN_SESSION_SECRET || '').trim() || runtimeFallbackSecret,
  oidc: {
    issuerUrl: (process.env.OIDC_ISSUER_URL || '').trim(),
    clientId: (process.env.OIDC_CLIENT_ID || '').trim(),
    clientSecret: (process.env.OIDC_CLIENT_SECRET || '').trim(),
    redirectUri: (process.env.OIDC_REDIRECT_URI || '').trim(),
    allowedEmails: (process.env.OIDC_ALLOWED_EMAILS || '')
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  },
  aws: {
    region: process.env.AWS_REGION || 'us-east-1',
    s3Bucket: (process.env.AWS_S3_BUCKET || '').trim(),
    s3PublicBaseUrl: (process.env.AWS_S3_PUBLIC_BASE_URL || '').trim(),
  },
  jobs: {
    archiveAfterDays: Number.parseInt(process.env.ARCHIVE_AFTER_DAYS || '90', 10),
    uploadOrphanHours: Number.parseInt(process.env.UPLOAD_ORPHAN_HOURS || '24', 10),
  },
  metricsAuthToken: (process.env.METRICS_AUTH_TOKEN || '').trim(),
};
