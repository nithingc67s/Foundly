import { asyncHandler } from '../../utils/asyncHandler.js';
import * as trackingService from './tracking.service.js';

export const getPublicTracking = asyncHandler(async (req, res) => {
  const timeline = await trackingService.getPublicTrackingTimeline(req.params.reference);
  res.json({
    success: true,
    data: timeline,
  });
});

export const verifyTracking = asyncHandler(async (req, res) => {
  const result = await trackingService.verifyTrackingManagementAccess(req.validatedBody);
  res.json({
    success: true,
    data: result,
  });
});

export const decideClaimByFinder = asyncHandler(async (req, res) => {
  const result = await trackingService.decideClaimWithTrackingSecret({
    claimReference: req.params.claimReference,
    ...req.validatedBody,
  });
  res.json({
    success: true,
    data: result,
  });
});

export const updateItemStatusByFinder = asyncHandler(async (req, res) => {
  const result = await trackingService.updateStatusWithTrackingSecret(req.validatedBody);
  res.json({
    success: true,
    data: result,
  });
});
