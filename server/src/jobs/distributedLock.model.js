import mongoose from 'mongoose';

const distributedLockSchema = new mongoose.Schema({
  lockKey: {
    type: String,
    required: true,
    unique: true,
  },
  ownerId: {
    type: String,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expireAfterSeconds: 0 },
  },
});

export const DistributedLock =
  mongoose.models.DistributedLock || mongoose.model('DistributedLock', distributedLockSchema);
