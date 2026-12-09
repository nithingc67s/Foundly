import { Claim } from './claim.model.js';
import { Item } from '../items/item.model.js';
import { AuditLog } from '../moderation/auditLog.model.js';
import { CLAIM_STATUSES, ITEM_STATUSES, isValidStatusTransition } from '../../utils/constants.js';
import { generateClaimReference } from '../../utils/referenceGenerator.js';
import {
  decryptSensitivePayload,
  encryptSensitivePayload,
  maskContactString,
} from '../../services/encryption.service.js';
import { dispatchNotificationEvent } from '../../services/notification.service.js';
import { claimSubmissionsCounter } from '../../config/metrics.js';
import { AppError } from '../../utils/AppError.js';

async function createUniqueClaimReference() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateClaimReference();
    const exists = await Claim.exists({ claimReference: candidate });
    if (!exists) return candidate;
  }
  throw new AppError('Unable to generate unique claim reference', 500, 'CLAIM_REF_FAILED');
}

export async function submitClaim(itemReference, payload) {
  const normalizedRef = String(itemReference || '').trim().toUpperCase();
  const item = await Item.findOne({
    itemReference: normalizedRef,
    isFlaggedSpam: { $ne: true },
  });

  if (!item) {
    throw new AppError('Item report not found', 404, 'ITEM_NOT_FOUND');
  }

  if ([ITEM_STATUSES.RETURNED, ITEM_STATUSES.ARCHIVED].includes(item.status)) {
    throw new AppError(
      'Claims cannot be submitted for items that are already returned or archived',
      400,
      'ITEM_NOT_CLAIMABLE'
    );
  }

  const existingOpenClaims = await Claim.find({
    itemId: item._id,
    claimStatus: { $in: [CLAIM_STATUSES.SUBMITTED, CLAIM_STATUSES.UNDER_REVIEW] },
  });

  const normalizedIncomingContact = payload.contactDetails.trim().toLowerCase();
  for (const existing of existingOpenClaims) {
    const decrypted = decryptSensitivePayload(existing.encryptedContactDetails);
    if (decrypted?.contactDetails?.trim().toLowerCase() === normalizedIncomingContact) {
      throw new AppError(
        'An active claim from this contact is already pending review for this item',
        409,
        'DUPLICATE_CLAIM'
      );
    }
  }

  if (existingOpenClaims.length >= 10) {
    throw new AppError(
      'This report has reached the maximum number of concurrent active claims',
      429,
      'CLAIM_QUOTA_REACHED'
    );
  }

  const claimReference = await createUniqueClaimReference();
  const claim = await Claim.create({
    claimReference,
    itemId: item._id,
    itemReference: item.itemReference,
    claimantName: payload.claimantName,
    encryptedContactDetails: encryptSensitivePayload({
      claimantName: payload.claimantName,
      contactDetails: payload.contactDetails,
    }),
    encryptedVerificationAnswers: encryptSensitivePayload({
      identifyingCharacteristics: payload.identifyingCharacteristics,
      supportingInformation: payload.supportingInformation || '',
    }),
    claimStatus: CLAIM_STATUSES.SUBMITTED,
    submittedAt: new Date(),
  });

  if (
    [ITEM_STATUSES.FOUND, ITEM_STATUSES.LOST].includes(item.status) &&
    isValidStatusTransition(item.status, ITEM_STATUSES.CLAIM_PENDING)
  ) {
    item.status = ITEM_STATUSES.CLAIM_PENDING;
    await item.save();
  }

  claimSubmissionsCounter.inc({ status: CLAIM_STATUSES.SUBMITTED });
  await dispatchNotificationEvent('CLAIM_SUBMITTED', {
    itemReference: item.itemReference,
    claimReference: claim.claimReference,
  });

  return {
    claimReference: claim.claimReference,
    itemReference: item.itemReference,
    claimStatus: claim.claimStatus,
    submittedAt: claim.submittedAt,
  };
}

export async function reviewClaimDecision({ claim, decision, reviewNotes, actorReference }) {
  if (![CLAIM_STATUSES.UNDER_REVIEW, CLAIM_STATUSES.APPROVED, CLAIM_STATUSES.REJECTED].includes(decision)) {
    throw new AppError('Invalid claim decision status', 400, 'INVALID_CLAIM_DECISION');
  }

  const item = await Item.findById(claim.itemId);
  if (!item) {
    throw new AppError('Associated item not found', 404, 'ITEM_NOT_FOUND');
  }

  claim.claimStatus = decision;
  claim.reviewedAt = new Date();
  claim.reviewNotes = reviewNotes || null;
  claim.reviewedBy = actorReference;
  await claim.save();

  if (decision === CLAIM_STATUSES.APPROVED) {
    if (!isValidStatusTransition(item.status, ITEM_STATUSES.CLAIM_APPROVED)) {
      throw new AppError(
        `Cannot transition item from ${item.status} to ${ITEM_STATUSES.CLAIM_APPROVED}`,
        409,
        'INVALID_STATUS_TRANSITION'
      );
    }
    item.status = ITEM_STATUSES.CLAIM_APPROVED;
    await item.save();

    await Claim.updateMany(
      {
        itemId: item._id,
        _id: { $ne: claim._id },
        claimStatus: { $in: [CLAIM_STATUSES.SUBMITTED, CLAIM_STATUSES.UNDER_REVIEW] },
      },
      {
        $set: {
          claimStatus: CLAIM_STATUSES.REJECTED,
          reviewedAt: new Date(),
          reviewNotes: 'Another ownership claim was verified and approved.',
          reviewedBy: actorReference,
        },
      }
    );
  } else if (decision === CLAIM_STATUSES.REJECTED) {
    const remainingOpen = await Claim.countDocuments({
      itemId: item._id,
      claimStatus: { $in: [CLAIM_STATUSES.SUBMITTED, CLAIM_STATUSES.UNDER_REVIEW] },
    });
    if (remainingOpen === 0 && item.status === ITEM_STATUSES.CLAIM_PENDING) {
      item.status = item.reportType;
      await item.save();
    }
  }

  await AuditLog.create({
    action: `CLAIM_${decision}`,
    targetType: 'CLAIM',
    targetId: claim.claimReference,
    actorReference,
    metadata: {
      itemReference: item.itemReference,
      reviewNotes: reviewNotes || '',
    },
  });

  claimSubmissionsCounter.inc({ status: decision });
  await dispatchNotificationEvent('CLAIM_REVIEWED', {
    itemReference: item.itemReference,
    claimReference: claim.claimReference,
    decision,
  });

  return { claim, item };
}

export function serializeClaimForAuthorizedReviewer(claimDoc, includeFullContact = false) {
  const contact = decryptSensitivePayload(claimDoc.encryptedContactDetails);
  const answers = decryptSensitivePayload(claimDoc.encryptedVerificationAnswers);

  return {
    id: String(claimDoc._id),
    claimReference: claimDoc.claimReference,
    itemReference: claimDoc.itemReference,
    claimantName: claimDoc.claimantName,
    contactDetails: includeFullContact
      ? contact?.contactDetails || '***'
      : maskContactString(contact?.contactDetails),
    identifyingCharacteristics: answers?.identifyingCharacteristics || '',
    supportingInformation: answers?.supportingInformation || '',
    claimStatus: claimDoc.claimStatus,
    submittedAt: claimDoc.submittedAt,
    reviewedAt: claimDoc.reviewedAt,
    reviewNotes: claimDoc.reviewNotes,
  };
}
