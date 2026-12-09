import mongoose from 'mongoose';

const adminConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'primary_admin',
    },
    passcodeHash: {
      type: String,
      required: true,
    },
    claimedBy: {
      type: String,
      default: 'operator',
    },
    claimedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

export const AdminConfig = mongoose.models.AdminConfig || mongoose.model('AdminConfig', adminConfigSchema);
