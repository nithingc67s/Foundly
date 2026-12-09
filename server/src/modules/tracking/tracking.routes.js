import { Router } from 'express';
import * as trackingController from './tracking.controller.js';
import {
  finderClaimDecisionSchema,
  finderStatusUpdateSchema,
  verifyTrackingSchema,
} from './tracking.service.js';
import { validateBody } from '../../middleware/validation.middleware.js';
import { trackingVerifyLimiter } from '../../middleware/rateLimit.middleware.js';

export const trackingRouter = Router();

trackingRouter.get('/:reference', trackingController.getPublicTracking);
trackingRouter.post(
  '/verify',
  trackingVerifyLimiter,
  validateBody(verifyTrackingSchema),
  trackingController.verifyTracking
);
trackingRouter.post(
  '/claims/:claimReference/decision',
  trackingVerifyLimiter,
  validateBody(finderClaimDecisionSchema),
  trackingController.decideClaimByFinder
);
trackingRouter.patch(
  '/status',
  trackingVerifyLimiter,
  validateBody(finderStatusUpdateSchema),
  trackingController.updateItemStatusByFinder
);
