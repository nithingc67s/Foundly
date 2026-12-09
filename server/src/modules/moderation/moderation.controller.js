import { asyncHandler } from '../../utils/asyncHandler.js';
import * as moderationService from './moderation.service.js';

export const getAuthStatus = asyncHandler(async (_req, res) => {
  const status = await moderationService.getAdminAuthStatus();
  res.json({ success: true, data: status });
});

export const setupAdmin = asyncHandler(async (req, res) => {
  const result = await moderationService.bootstrapAdminPasscode(req.validatedBody);
  res.status(201).json({ success: true, data: result });
});

export const loginAdmin = asyncHandler(async (req, res) => {
  const result = await moderationService.authenticateAdminPasscode(req.validatedBody);
  res.json({ success: true, data: result });
});

export const getAdminItems = asyncHandler(async (req, res) => {
  const result = await moderationService.listAdminItems(req.query);
  res.json({ success: true, data: result.items, pagination: result.pagination });
});

export const getAdminClaims = asyncHandler(async (req, res) => {
  const result = await moderationService.listAdminClaims(req.query);
  res.json({ success: true, data: result.claims, pagination: result.pagination });
});

export const patchAdminClaim = asyncHandler(async (req, res) => {
  const result = await moderationService.moderateClaim(
    req.params.id,
    req.validatedBody,
    req.admin.actor
  );
  res.json({ success: true, data: result });
});

export const patchAdminItemStatus = asyncHandler(async (req, res) => {
  const result = await moderationService.updateItemStatusByAdmin(
    req.params.id,
    req.validatedBody,
    req.admin.actor
  );
  res.json({ success: true, data: result });
});

export const deleteAdminItem = asyncHandler(async (req, res) => {
  const result = await moderationService.deleteItemByAdmin(req.params.id, req.admin.actor);
  res.json({ success: true, data: result });
});

export const getAdminAnalytics = asyncHandler(async (_req, res) => {
  const result = await moderationService.getAdminAnalyticsAndAudit();
  res.json({ success: true, data: result });
});

export const upsertAdminCategory = asyncHandler(async (req, res) => {
  const result = await moderationService.upsertCategory(req.validatedBody, req.admin.actor);
  res.json({ success: true, data: result });
});
