import crypto from 'crypto';
import { z } from 'zod';
import { Item } from '../items/item.model.js';
import { Claim } from '../claims/claim.model.js';
import { AuditLog } from './auditLog.model.js';
import { AdminConfig } from './adminConfig.model.js';
import { Category } from './category.model.js';
import { env } from '../../config/env.js';
import {
  hashPasswordScrypt,
  issueAdminSessionToken,
  verifyPasswordScrypt,
} from '../../middleware/adminAuth.middleware.js';
import {
  reviewClaimDecision,
  serializeClaimForAuthorizedReviewer,
} from '../claims/claim.service.js';
import { getPublicAnalytics } from '../analytics/analytics.service.js';
import { decryptSensitivePayload } from '../../services/encryption.service.js';
import { deleteUploadedImage } from '../../services/storage.service.js';
import {
  CLAIM_STATUSES,
  ITEM_CATEGORIES,
  ITEM_STATUSES,
  isValidStatusTransition,
} from '../../utils/constants.js';
import { AppError } from '../../utils/AppError.js';

export const adminSetupSchema = z.object({
  passcode: z.string().min(8, 'Passcode must be at least 8 characters').max(128),
  operatorName: z.string().trim().min(2).max(80).optional().default('primary-operator'),
});

export const adminLoginSchema = z.object({
  passcode: z.string().min(1, 'Passcode is required').max(128),
});

export const adminClaimPatchSchema = z.object({
  claimStatus: z.enum([CLAIM_STATUSES.UNDER_REVIEW, CLAIM_STATUSES.APPROVED, CLAIM_STATUSES.REJECTED]),
  reviewNotes: z.string().trim().max(1000).optional().default(''),
});

export const adminItemStatusSchema = z.object({
  status: z.enum(Object.values(ITEM_STATUSES)),
  isFlaggedSpam: z.boolean().optional(),
  moderationNotes: z.string().trim().max(500).optional(),
});

export const adminCategorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().max(240).optional().default(''),
  isActive: z.boolean().optional().default(true),
});

function timingSafeCompareText(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function getAdminAuthStatus() {
  const existingConfig = await AdminConfig.findOne({ key: 'primary_admin' }).lean();
  const oidcEnabled = Boolean(env.oidc.issuerUrl && env.oidc.clientId && env.oidc.clientSecret);
  const configured = Boolean(env.adminPasscode || existingConfig || oidcEnabled);

  return {
    configured,
    requiresSetup: !env.adminPasscode && !existingConfig,
    oidcEnabled,
    oidcAuthorizeUrl: oidcEnabled
      ? `${env.oidc.issuerUrl.replace(/\/+$/, '')}/authorize?client_id=${encodeURIComponent(
          env.oidc.clientId
        )}&response_type=code&scope=openid%20profile%20email&redirect_uri=${encodeURIComponent(
          env.oidc.redirectUri || `${env.appUrl}/api/v1/admin/auth/oidc/callback`
        )}`
      : null,
  };
}

export async function bootstrapAdminPasscode({ passcode, operatorName }) {
  if (env.adminPasscode) {
    throw new AppError(
      'Administrative passcode is already managed via server environment configuration',
      409,
      'ADMIN_ALREADY_CONFIGURED'
    );
  }

  const existing = await AdminConfig.findOne({ key: 'primary_admin' });
  if (existing) {
    throw new AppError(
      'Administrative credential has already been claimed',
      409,
      'ADMIN_ALREADY_CONFIGURED'
    );
  }

  const passcodeHash = hashPasswordScrypt(passcode);
  try {
    await AdminConfig.create({
      key: 'primary_admin',
      passcodeHash,
      claimedBy: operatorName || 'primary-operator',
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new AppError('Administrative credential has already been claimed', 409, 'ADMIN_ALREADY_CONFIGURED');
    }
    throw err;
  }

  await AuditLog.create({
    action: 'ADMIN_BOOTSTRAP_CLAIMED',
    targetType: 'SYSTEM',
    targetId: 'primary_admin',
    actorReference: operatorName || 'primary-operator',
    metadata: {},
  });

  const token = issueAdminSessionToken({
    actor: operatorName || 'primary-operator',
    authMethod: 'scrypt_passcode',
  });

  return { token, actor: operatorName || 'primary-operator' };
}

export async function authenticateAdminPasscode({ passcode }) {
  if (env.adminPasscode) {
    if (!timingSafeCompareText(passcode, env.adminPasscode)) {
      throw new AppError('Invalid administrative credentials', 401, 'INVALID_ADMIN_CREDENTIALS');
    }
    const token = issueAdminSessionToken({
      actor: 'env-admin',
      authMethod: 'env_passcode',
    });
    return { token, actor: 'env-admin' };
  }

  const existing = await AdminConfig.findOne({ key: 'primary_admin' });
  if (!existing) {
    throw new AppError(
      'Administrator access is not yet initialized. Complete initial setup first.',
      412,
      'ADMIN_SETUP_REQUIRED'
    );
  }

  if (!verifyPasswordScrypt(passcode, existing.passcodeHash)) {
    throw new AppError('Invalid administrative credentials', 401, 'INVALID_ADMIN_CREDENTIALS');
  }

  const token = issueAdminSessionToken({
    actor: existing.claimedBy || 'primary-operator',
    authMethod: 'scrypt_passcode',
  });

  return { token, actor: existing.claimedBy || 'primary-operator' };
}

export async function listAdminItems({ page = 1, limit = 20, status, flaggedOnly }) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
  const filter = {};
  if (status) filter.status = status;
  if (flaggedOnly === 'true' || flaggedOnly === true) filter.isFlaggedSpam = true;

  const [items, total] = await Promise.all([
    Item.find(filter)
      .sort({ createdAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .lean(),
    Item.countDocuments(filter),
  ]);

  return {
    items: items.map((doc) => {
      const contact = decryptSensitivePayload(doc.encryptedContactDetails);
      const privateNotes = decryptSensitivePayload(doc.privateVerificationData);
      return {
        id: String(doc._id),
        itemReference: doc.itemReference,
        itemName: doc.itemName,
        category: doc.category,
        reportType: doc.reportType,
        location: doc.location,
        status: doc.status,
        lostOrFoundDate: doc.lostOrFoundDate,
        publicImageUrl: doc.publicImageUrl,
        contactName: doc.contactName,
        contactDetails: contact?.contactDetails || '***',
        privateCharacteristics: privateNotes?.secretCharacteristics || privateNotes?.notes || '',
        isFlaggedSpam: Boolean(doc.isFlaggedSpam),
        moderationNotes: doc.moderationNotes || '',
        createdAt: doc.createdAt,
        archivedAt: doc.archivedAt,
      };
    }),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function listAdminClaims({ page = 1, limit = 20, claimStatus }) {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(50, Math.max(1, Number.parseInt(limit, 10) || 20));
  const filter = {};
  if (claimStatus) filter.claimStatus = claimStatus;

  const [claims, total] = await Promise.all([
    Claim.find(filter)
      .sort({ submittedAt: -1 })
      .skip((safePage - 1) * safeLimit)
      .limit(safeLimit)
      .populate('itemId', 'itemReference itemName category reportType status privateVerificationData')
      .lean(),
    Claim.countDocuments(filter),
  ]);

  return {
    claims: claims.map((c) => {
      const serialized = serializeClaimForAuthorizedReviewer(c, true);
      const itemPrivate = c.itemId?.privateVerificationData
        ? decryptSensitivePayload(c.itemId.privateVerificationData)
        : null;
      return {
        ...serialized,
        itemName: c.itemId?.itemName || 'Unknown item',
        itemStatus: c.itemId?.status || '',
        itemReportType: c.itemId?.reportType || '',
        itemSecretCharacteristics:
          itemPrivate?.secretCharacteristics || itemPrivate?.notes || '',
      };
    }),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}

export async function moderateClaim(claimIdOrRef, { claimStatus, reviewNotes }, actorReference) {
  const query = /^[0-9a-fA-F]{24}$/.test(claimIdOrRef)
    ? { _id: claimIdOrRef }
    : { claimReference: String(claimIdOrRef).toUpperCase() };
  const claim = await Claim.findOne(query);
  if (!claim) {
    throw new AppError('Claim record not found', 404, 'CLAIM_NOT_FOUND');
  }

  const { claim: updatedClaim, item } = await reviewClaimDecision({
    claim,
    decision: claimStatus,
    reviewNotes,
    actorReference,
  });

  return {
    claim: serializeClaimForAuthorizedReviewer(updatedClaim, true),
    itemStatus: item.status,
  };
}

export async function updateItemStatusByAdmin(
  itemIdOrRef,
  { status, isFlaggedSpam, moderationNotes },
  actorReference
) {
  const query = /^[0-9a-fA-F]{24}$/.test(itemIdOrRef)
    ? { _id: itemIdOrRef }
    : { itemReference: String(itemIdOrRef).toUpperCase() };
  const item = await Item.findOne(query);
  if (!item) {
    throw new AppError('Item record not found', 404, 'ITEM_NOT_FOUND');
  }

  if (status && status !== item.status && !isValidStatusTransition(item.status, status)) {
    throw new AppError(
      `Invalid status transition from ${item.status} to ${status}`,
      409,
      'INVALID_STATUS_TRANSITION'
    );
  }

  if (status) {
    item.status = status;
    if (status === ITEM_STATUSES.ARCHIVED && !item.archivedAt) {
      item.archivedAt = new Date();
    }
  }
  if (typeof isFlaggedSpam === 'boolean') {
    item.isFlaggedSpam = isFlaggedSpam;
  }
  if (typeof moderationNotes === 'string') {
    item.moderationNotes = moderationNotes;
  }

  await item.save();

  await AuditLog.create({
    action: isFlaggedSpam ? 'ITEM_FLAGGED_SPAM' : `ADMIN_ITEM_STATUS_${item.status}`,
    targetType: 'ITEM',
    targetId: item.itemReference,
    actorReference,
    metadata: {
      status: item.status,
      isFlaggedSpam: item.isFlaggedSpam,
      moderationNotes: item.moderationNotes,
    },
  });

  return {
    id: String(item._id),
    itemReference: item.itemReference,
    status: item.status,
    isFlaggedSpam: item.isFlaggedSpam,
    moderationNotes: item.moderationNotes,
  };
}

export async function deleteItemByAdmin(itemIdOrRef, actorReference) {
  const query = /^[0-9a-fA-F]{24}$/.test(itemIdOrRef)
    ? { _id: itemIdOrRef }
    : { itemReference: String(itemIdOrRef).toUpperCase() };
  const item = await Item.findOne(query);
  if (!item) {
    throw new AppError('Item record not found', 404, 'ITEM_NOT_FOUND');
  }

  if (item.imageKey) {
    await deleteUploadedImage(item.imageKey);
  }

  await Claim.deleteMany({ itemId: item._id });
  await Item.deleteOne({ _id: item._id });

  await AuditLog.create({
    action: 'ITEM_REMOVED',
    targetType: 'ITEM',
    targetId: item.itemReference,
    actorReference,
    metadata: { itemName: item.itemName, reportType: item.reportType },
  });

  return { removedReference: item.itemReference };
}

export async function listAndManageCategories() {
  const existing = await Category.find().sort({ name: 1 }).lean();
  if (existing.length === 0) {
    const docs = ITEM_CATEGORIES.map((name) => ({ name, description: '', isActive: true }));
    await Category.insertMany(docs, { ordered: false }).catch(() => {});
    return Category.find().sort({ name: 1 }).lean();
  }
  return existing;
}

export async function upsertCategory(payload, actorReference) {
  const category = await Category.findOneAndUpdate(
    { name: payload.name },
    { description: payload.description || '', isActive: payload.isActive },
    { upsert: true, new: true }
  ).lean();

  await AuditLog.create({
    action: 'CATEGORY_UPDATED',
    targetType: 'CATEGORY',
    targetId: category.name,
    actorReference,
    metadata: { isActive: category.isActive },
  });

  return category;
}

export async function getAdminAnalyticsAndAudit() {
  const [metrics, recentAuditLogs, flaggedCount, categories] = await Promise.all([
    getPublicAnalytics(),
    AuditLog.find().sort({ timestamp: -1 }).limit(30).lean(),
    Item.countDocuments({ isFlaggedSpam: true }),
    listAndManageCategories(),
  ]);

  return {
    metrics: {
      ...metrics,
      flaggedSpamCount: flaggedCount,
    },
    recentAuditLogs,
    categories,
  };
}
