import { Router } from 'express';
import * as locationController from './location.controller.js';
import { suggestLocationSchema } from './location.service.js';
import { validateBody } from '../../middleware/validation.middleware.js';
import { reportSubmissionLimiter } from '../../middleware/rateLimit.middleware.js';

export const locationsRouter = Router();

locationsRouter.get('/', locationController.getLocations);
locationsRouter.post(
  '/suggestions',
  reportSubmissionLimiter,
  validateBody(suggestLocationSchema),
  locationController.createLocationSuggestion
);
