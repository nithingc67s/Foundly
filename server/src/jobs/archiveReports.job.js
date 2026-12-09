import crypto from 'crypto';
import { DistributedLock } from './distributedLock.model.js';
import { Item } from '../modules/items/item.model.js';
import { AuditLog } from '../modules/moderation/auditLog.model.js';
import { ITEM_STATUSES } from '../utils/constants.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

async function acquireDistributedLock(lockKey, ttlMs = 120000) {
  const ownerId = crypto.randomUUID();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);

  try {
    await DistributedLock.deleteMany({ lockKey, expiresAt: { $lte: now } });
    await DistributedLock.create({ lockKey, ownerId, expiresAt });
    return ownerId;
  } catch {
    return null;
  }
}

async function releaseDistributedLock(lockKey, ownerId) {
  if (!ownerId) return;
  await DistributedLock.deleteOne({ lockKey, ownerId }).catch(() => {});
}

export async function runArchiveExpiredReportsJob(archiveAfterDays = env.jobs.archiveAfterDays) {
  const lockKey = 'job:archive_expired_reports';
  const ownerId = await acquireDistributedLock(lockKey);
  if (!ownerId) {
    logger.debug('Archive job skipped because another replica holds the distributed lock');
    return { skipped: true, archivedCount: 0 };
  }

  try {
    const cutoff = new Date(Date.now() - archiveAfterDays * 24 * 60 * 60 * 1000);
    const candidates = await Item.find({
      status: { $in: [ITEM_STATUSES.LOST, ITEM_STATUSES.FOUND] },
      createdAt: { $lt: cutoff },
    }).select('itemReference');

    if (candidates.length === 0) {
      return { skipped: false, archivedCount: 0 };
    }

    const now = new Date();
    const result = await Item.updateMany(
      { _id: { $in: candidates.map((c) => c._id) } },
      { $set: { status: ITEM_STATUSES.ARCHIVED, archivedAt: now } }
    );

    await AuditLog.create({
      action: 'AUTO_ARCHIVE_EXPIRED_REPORTS',
      targetType: 'SYSTEM',
      targetId: 'archive_job',
      actorReference: 'system:worker',
      metadata: {
        archivedCount: result.modifiedCount,
        cutoffDate: cutoff.toISOString(),
      },
    });

    logger.info('Archived expired reports', { archivedCount: result.modifiedCount });
    return { skipped: false, archivedCount: result.modifiedCount };
  } finally {
    await releaseDistributedLock(lockKey, ownerId);
  }
}
