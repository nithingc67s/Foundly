import { asyncHandler } from '../../utils/asyncHandler.js';
import * as locationService from './location.service.js';

export const getLocations = asyncHandler(async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q : '';
  const locations = await locationService.listLocations(q);
  res.json({
    success: true,
    data: locations,
  });
});

export const createLocationSuggestion = asyncHandler(async (req, res) => {
  const location = await locationService.suggestLocation(req.validatedBody);
  res.status(201).json({
    success: true,
    data: location,
  });
});
