import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

function createLimiter({ windowMs, max, code, message }) {
  return rateLimit({
    windowMs,
    max: env.isTest && !process.env.FORCE_RATE_LIMIT ? 1000 : max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code,
          message,
          requestId: req.requestId,
        },
      });
    },
  });
}

export const publicApiLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 300,
  code: 'RATE_LIMIT_EXCEEDED',
  message: 'Too many requests from this client. Please try again shortly.',
});

export const reportSubmissionLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  code: 'SUBMISSION_RATE_LIMIT',
  message: 'Too many report submissions in a short period. Please wait before submitting again.',
});

export const claimSubmissionLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  code: 'CLAIM_RATE_LIMIT',
  message: 'Too many claim attempts. Please wait before submitting another claim.',
});

export const trackingVerifyLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 25,
  code: 'TRACKING_RATE_LIMIT',
  message: 'Too many tracking verification attempts. Please try again later.',
});

export const adminAuthLimiter = createLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  code: 'ADMIN_AUTH_RATE_LIMIT',
  message: 'Too many administrative sign-in attempts. Please wait and try again.',
});
