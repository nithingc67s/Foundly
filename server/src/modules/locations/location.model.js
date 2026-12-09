import mongoose from 'mongoose';

const locationSchema = new mongoose.Schema(
  {
    locationName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    state: {
      type: String,
      default: '',
      trim: true,
      maxlength: 80,
    },
    country: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

locationSchema.index({ locationName: 1, city: 1 }, { unique: true, name: 'location_unique_idx' });

export const Location = mongoose.models.Location || mongoose.model('Location', locationSchema);
