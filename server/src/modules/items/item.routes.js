import { Router } from 'express';
import * as itemController from './item.controller.js';
import {
  createFoundItemSchema,
  createLostItemSchema,
  listItemsQuerySchema,
} from './item.validation.js';
import { validateBody, validateQuery } from '../../middleware/validation.middleware.js';
import { optionalItemImageUpload } from '../../middleware/upload.middleware.js';
import { reportSubmissionLimiter } from '../../middleware/rateLimit.middleware.js';

export const itemsRouter = Router();

itemsRouter.get('/', validateQuery(listItemsQuerySchema), itemController.listItems);
itemsRouter.get('/search', validateQuery(listItemsQuerySchema), itemController.searchItems);
itemsRouter.get('/:reference', itemController.getItemDetails);

itemsRouter.post(
  '/lost',
  reportSubmissionLimiter,
  optionalItemImageUpload,
  validateBody(createLostItemSchema),
  itemController.reportLostItem
);

itemsRouter.post(
  '/found',
  reportSubmissionLimiter,
  optionalItemImageUpload,
  validateBody(createFoundItemSchema),
  itemController.reportFoundItem
);
