import { z } from 'zod';
import { Item } from '../items/item.model.js';
import { Claim } from '../claims/claim.model.js';
import { AuditLog } from '../moderation/auditLog.model.js';
import { toPublicItemDto } from '../items/item.service.js';
import {
  reviewClaimDecision,
  serializeClaimForAuthorizedReviewer,
} from '../claims/claim.service.js';
import { decryptSensitivePayload } from '../../services/encryption.service.js';
import { verifyTrackingToken } from '../../utils/referenceGenerator.js';
import { CLAIM_STATUSES, ITEM_STATUSES, isValidStatusTransition } from '../../utils/constants.js';
import { AppError } from '../../utils/AppError.js';

export const verifyTrackingSchema = z.object({
  itemReference: z.string().trim().min(4).max(40),
  trackingToken: z.string().trim().min(10).max(128),
});

export const finderClaimDecisionSchema = z.object({
  itemReference: z.string().trim().min(4).max(40),
  trackingToken: z.string().trim().min(10).max(128),
  decision: z.enum([CLAIM_STATUSES.UNDER_REVIEW, CLAIM_STATUSES.APPROVED, CLAIM_STATUSES.REJECTED]),
  reviewNotes: z.string().trim().max(1000).optional().default(''),
});

export const finderStatusUpdateSchema = z.object({
  itemReference: z.string().trim().min(4).max(40),
  trackingToken: z.string().trim().min(10).max(128),
  status: z.enum([ITEM_STATUSES.RETURNED, ITEM_STATUSES.ARCHIVED]),
});

export async function getPublicTrackingTimeline(reference) {
  const normalizedRef = String(reference || '').trim().toUpperCase();
  const item = await Item.findOne({ itemReference: normalizedRef }).lean();

  if (!item) {
    throw new AppError('Tracking reference not found', 404, 'TRACKING_NOT_FOUND');
  }

  const claims = await Claim.find({ itemId: item._id })
    .select('claimStatus submittedAt reviewedAt')
    .sort({ submittedAt: 1 })
    .lean();

  const hasClaimReceived = claims.length > 0;
  const hasUnderReview = claims.some((c) => c.claimStatus === CLAIM_STATUSES.UNDER_REVIEW);
  const hasApproved = claims.some((c) => c.claimStatus === CLAIM_STATUSES.APPROVED);
  const hasRejected =
    claims.length > 0 && claims.every((c) => c.claimStatus === CLAIM_STATUSES.REJECTED);

  const milestones = [
    {
      key: 'REPORT_SUBMITTED',
      label: 'Report submitted',
      completed: true,
      timestamp: item.createdAt,
    },
    {
      key: 'CLAIM_RECEIVED',
      label: 'Claim received',
      completed: hasClaimReceived,
      timestamp: claims[0]?.submittedAt || null,
    },
    {
      key: 'CLAIM_UNDER_REVIEW',
      label: 'Claim under review',
      completed: hasUnderReview || hasApproved || item.status === ITEM_STATUSES.CLAIM_PENDING,
      timestamp: claims.find((c) => c.reviewedAt)?.reviewedAt || null,
    },
    {
      key: 'CLAIM_APPROVED',
      label: 'Claim approved',
      completed: hasApproved || [ITEM_STATUSES.CLAIM_APPROVED, ITEM_STATUSES.RETURNED].includes(item.status),
      timestamp: claims.find((c) => c.claimStatus === CLAIM_STATUSES.APPROVED)?.reviewedAt || null,
    },
    {
      key: 'CLAIM_REJECTED',
      label: 'Claim rejected',
      completed: hasRejected && item.status !== ITEM_STATUSES.RETURNED,
      timestamp: hasRejected ? claims[claims.length - 1]?.reviewedAt || null : null,
    },
    {
      key: 'ITEM_RETURNED',
      label: 'Item returned',
      completed: item.status === ITEM_STATUSES.RETURNED,
      timestamp: item.status === ITEM_STATUSES.RETURNED ? item.updatedAt : null,
    },
    {
      key: 'REPORT_ARCHIVED',
      label: 'Report archived',
      completed: item.status === ITEM_STATUSES.ARCHIVED,
      timestamp: item.archivedAt || null,
    },
  ];

  return {
    itemReference: item.itemReference,
    itemName: item.itemName,
    reportType: item.reportType,
    category: item.category,
    currentStatus: item.status,
    claimsCount: claims.length,
    milestones,
    updatedAt: item.updatedAt,
  };
}

async function authenticateReporterBySecret(itemReference, trackingToken) {
  const normalizedRef = String(itemReference || '').trim().toUpperCase();
  const item = await Item.findOne({ itemReference: normalizedRef });
  if (!item) {
    throw new AppError('Invalid report reference or tracking secret', 401, 'INVALID_TRACKING_CREDENTIALS');
  }
  const valid = verifyTrackingToken(trackingToken, item.trackingTokenHash);
  if (!valid) {
    throw new AppError('Invalid report reference or tracking secret', 401, 'INVALID_TRACKING_CREDENTIALS');
  }
  return item;
}

export async function verifyTrackingManagementAccess({ itemReference, trackingToken }) {
  const item = await authenticateReporterBySecret(itemReference, trackingToken);
  const claims = await Claim.find({ itemId: item._id }).sort({ submittedAt: -1 });
  const privateData = decryptSensitivePayload(item.privateVerificationData);
  const timeline = await getPublicTrackingTimeline(item.itemReference);

  return {
    item: toPublicItemDto(item),
    privateVerificationNotes:
      privateData?.secretCharacteristics || privateData?.notes || null,
    timeline,
    claims: claims.map((c) =>
      serializeClaimForAuthorizedReviewer(c, c.claimStatus === CLAIM_STATUSES.APPROVED)
    ),
  };
}

export async function decideClaimWithTrackingSecret({
  claimReference,
  itemReference,
  trackingToken,
  decision,
  reviewNotes,
}) {
  const item = await authenticateReporterBySecret(itemReference, trackingToken);
  const claim = await Claim.findOne({
    claimReference: String(claimReference || '').trim().toUpperCase(),
    itemId: item._id,
  });

  if (!claim) {
    throw new AppError('Claim not found for this report', 404, 'CLAIM_NOT_FOUND');
  }

  const { claim: updatedClaim } = await reviewClaimDecision({
    claim,
    decision,
    reviewNotes,
    actorReference: `reporter:${item.itemReference}`,
  });

  return serializeClaimForAuthorizedReviewer(
    updatedClaim,
    updatedClaim.claimStatus === CLAIM_STATUSES.APPROVED
  );
}

export async function updateStatusWithTrackingSecret({ itemReference, trackingToken, status }) {
  const item = await authenticateReporterBySecret(itemReference, trackingToken);
  if (!isValidStatusTransition(item.status, status)) {
    throw new AppError(
      `Cannot transition item from ${item.status} to ${status}`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  item.status = status;
  if (status === ITEM_STATUSES.ARCHIVED) {
    item.archivedAt = new Date();
  }
  await item.save();

  await AuditLog.create({
    action: `REPORTER_STATUS_${status}`,
    targetType: 'ITEM',
    targetId: item.itemReference,
    actorReference: `reporter:${item.itemReference}`,
    metadata: { status },
  });

  return toPublicItemDto(item);
}
