import crypto from 'crypto';
import { DistributedLock } from './distributedLock.model.js';
import { Item } from '../modules/items/item.model.js';
import { listOrphanedLocalUploads } from '../services/storage.service.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

async function acquireLock(lockKey, ttlMs = 120000) {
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

export async function runCleanupAbandonedUploadsJob(
  maxAgeHours = env.jobs.uploadOrphanHours
) {
  const lockKey = 'job:cleanup_abandoned_uploads';
  const ownerId = await acquireLock(lockKey);
  if (!ownerId) {
    return { skipped: true, removedCount: 0 };
  }

  try {
    const activeItems = await Item.find({ imageKey: { $ne: null } }).select('imageKey').lean();
    const activeSet = new Set(activeItems.map((i) => i.imageKey));
    const removed = await listOrphanedLocalUploads(maxAgeHours, activeSet);

    if (removed.length > 0) {
      logger.info('Cleaned up orphaned uploads', { count: removed.length });
    }
    return { skipped: false, removedCount: removed.length };
  } finally {
    await DistributedLock.deleteOne({ lockKey, ownerId }).catch(() => {});
  }
}
