import crypto from 'crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000;

export function hashPasswordScrypt(password, saltHex = crypto.randomBytes(16).toString('hex')) {
  const derived = crypto.scryptSync(String(password), saltHex, 64).toString('hex');
  return `${saltHex}:${derived}`;
}

export function verifyPasswordScrypt(password, storedHash) {
  if (!password || !storedHash || !storedHash.includes(':')) return false;
  const [saltHex, expectedHex] = storedHash.split(':');
  const derived = crypto.scryptSync(String(password), saltHex, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

export function issueAdminSessionToken({ actor, authMethod }) {
  const payload = {
    sub: actor,
    role: 'ADMIN',
    authMethod,
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
    jti: crypto.randomUUID(),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', env.adminSessionSecret)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

export function verifyAdminSessionToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) {
    return null;
  }
  const [encodedPayload, providedSig] = token.split('.');
  const expectedSig = crypto
    .createHmac('sha256', env.adminSessionSecret)
    .update(encodedPayload)
    .digest('base64url');

  const a = Buffer.from(providedSig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    if (!decoded || decoded.role !== 'ADMIN' || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

export function requireAdminAuth(req, _res, next) {
  const authHeader = req.headers.authorization || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const cookieToken = req.cookies?.foundly_admin_session || null;
  const token = bearerToken || cookieToken;

  if (!token) {
    return next(new AppError('Administrative authentication required', 401, 'ADMIN_UNAUTHORIZED'));
  }

  if (cookieToken && !bearerToken) {
    const origin = req.headers.origin;
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const requestedWith = req.headers['x-requested-with'];
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) {
      const originHost = origin ? new URL(origin).host : null;
      if (!requestedWith && (!originHost || originHost !== host)) {
        return next(new AppError('CSRF validation failed for cookie session', 403, 'CSRF_FORBIDDEN'));
      }
    }
  }

  const session = verifyAdminSessionToken(token);
  if (!session) {
    return next(new AppError('Invalid or expired administrative session', 401, 'ADMIN_SESSION_INVALID'));
  }

  req.admin = {
    actor: session.sub,
    authMethod: session.authMethod,
    sessionId: session.jti,
  };
  return next();
}
