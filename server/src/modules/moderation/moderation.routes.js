import { Router } from 'express';
import * as moderationController from './moderation.controller.js';
import {
  adminCategorySchema,
  adminClaimPatchSchema,
  adminItemStatusSchema,
  adminLoginSchema,
  adminSetupSchema,
} from './moderation.service.js';
import { requireAdminAuth } from '../../middleware/adminAuth.middleware.js';
import { adminAuthLimiter } from '../../middleware/rateLimit.middleware.js';
import { validateBody } from '../../middleware/validation.middleware.js';

export const adminRouter = Router();

adminRouter.get('/auth/status', moderationController.getAuthStatus);
adminRouter.post(
  '/auth/setup',
  adminAuthLimiter,
  validateBody(adminSetupSchema),
  moderationController.setupAdmin
);
adminRouter.post(
  '/auth/login',
  adminAuthLimiter,
  validateBody(adminLoginSchema),
  moderationController.loginAdmin
);

adminRouter.use(requireAdminAuth);

adminRouter.get('/items', moderationController.getAdminItems);
adminRouter.get('/claims', moderationController.getAdminClaims);
adminRouter.patch('/claims/:id', validateBody(adminClaimPatchSchema), moderationController.patchAdminClaim);
adminRouter.patch(
  '/items/:id/status',
  validateBody(adminItemStatusSchema),
  moderationController.patchAdminItemStatus
);
adminRouter.delete('/items/:id', moderationController.deleteAdminItem);
adminRouter.get('/analytics', moderationController.getAdminAnalytics);
adminRouter.post(
  '/categories',
  validateBody(adminCategorySchema),
  moderationController.upsertAdminCategory
);
