import { z } from 'zod';
import { Location } from './location.model.js';

export const suggestLocationSchema = z.object({
  locationName: z.string().trim().min(2).max(140),
  city: z.string().trim().min(2).max(80),
  state: z.string().trim().max(80).optional().default(''),
  country: z.string().trim().min(2).max(80),
});

export async function listLocations(search = '') {
  const filter = search
    ? {
        $or: [
          { locationName: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
          { city: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } },
        ],
      }
    : {};

  return Location.find(filter).sort({ locationName: 1 }).limit(100).lean();
}

export async function suggestLocation(payload) {
  const location = await Location.findOneAndUpdate(
    { locationName: payload.locationName, city: payload.city },
    {
      $setOnInsert: {
        locationName: payload.locationName,
        city: payload.city,
        state: payload.state || '',
        country: payload.country,
      },
    },
    { upsert: true, new: true }
  ).lean();
  return location;
}
