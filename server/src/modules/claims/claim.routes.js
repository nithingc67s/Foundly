import { Router } from 'express';
import * as claimController from './claim.controller.js';
import { createClaimSchema } from './claim.validation.js';
import { validateBody } from '../../middleware/validation.middleware.js';
import { claimSubmissionLimiter } from '../../middleware/rateLimit.middleware.js';

export const claimsRouter = Router({ mergeParams: true });

claimsRouter.post(
  '/',
  claimSubmissionLimiter,
  validateBody(createClaimSchema),
  claimController.createClaim
);
