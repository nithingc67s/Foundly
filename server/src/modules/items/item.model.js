import mongoose from 'mongoose';
import { ITEM_CATEGORIES, ITEM_STATUSES, REPORT_TYPES } from '../../utils/constants.js';

const itemSchema = new mongoose.Schema(
  {
    itemReference: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    itemName: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    category: {
      type: String,
      required: true,
      enum: ITEM_CATEGORIES,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    reportType: {
      type: String,
      required: true,
      enum: Object.values(REPORT_TYPES),
    },
    location: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    lostOrFoundDate: {
      type: Date,
      required: true,
    },
    imageKey: {
      type: String,
      default: null,
    },
    publicImageUrl: {
      type: String,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: Object.values(ITEM_STATUSES),
      default: ITEM_STATUSES.LOST,
    },
    contactName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    encryptedContactDetails: {
      type: String,
      required: true,
    },
    privateVerificationData: {
      type: String,
      default: null,
    },
    trackingTokenHash: {
      type: String,
      required: true,
    },
    isFlaggedSpam: {
      type: Boolean,
      default: false,
    },
    moderationNotes: {
      type: String,
      default: null,
      maxlength: 500,
    },
    archivedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

itemSchema.index(
  { itemName: 'text', description: 'text', category: 'text', location: 'text' },
  { weights: { itemName: 10, location: 5, category: 4, description: 2 }, name: 'item_text_search_idx' }
);

itemSchema.index(
  { category: 1, status: 1, reportType: 1, createdAt: -1 },
  { name: 'item_filter_sort_idx' }
);

export const Item = mongoose.models.Item || mongoose.model('Item', itemSchema);
