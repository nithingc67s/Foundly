import mongoose from 'mongoose';

const platformMetricSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
      default: 'global',
    },
    totalLostReports: { type: Number, default: 0 },
    totalFoundReports: { type: Number, default: 0 },
    successfulReturns: { type: Number, default: 0 },
    activeClaims: { type: Number, default: 0 },
    archivedReports: { type: Number, default: 0 },
    computedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const PlatformMetric =
  mongoose.models.PlatformMetric || mongoose.model('PlatformMetric', platformMetricSchema);
