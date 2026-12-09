import { asyncHandler } from '../../utils/asyncHandler.js';
import * as analyticsService from './analytics.service.js';

export const getPublicMetrics = asyncHandler(async (_req, res) => {
  const metrics = await analyticsService.getPublicAnalytics();
  res.json({
    success: true,
    data: metrics,
  });
});
