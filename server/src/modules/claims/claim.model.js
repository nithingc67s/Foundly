import mongoose from 'mongoose';
import { CLAIM_STATUSES } from '../../utils/constants.js';

const claimSchema = new mongoose.Schema(
  {
    claimReference: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    itemId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Item',
      required: true,
      index: true,
    },
    itemReference: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    claimantName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 100,
    },
    encryptedContactDetails: {
      type: String,
      required: true,
    },
    encryptedVerificationAnswers: {
      type: String,
      required: true,
    },
    claimStatus: {
      type: String,
      required: true,
      enum: Object.values(CLAIM_STATUSES),
      default: CLAIM_STATUSES.SUBMITTED,
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
    reviewNotes: {
      type: String,
      default: null,
      maxlength: 1000,
    },
    reviewedBy: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: false,
  }
);

claimSchema.index({ itemId: 1, claimStatus: 1, submittedAt: -1 }, { name: 'claim_item_status_idx' });

export const Claim = mongoose.models.Claim || mongoose.model('Claim', claimSchema);
