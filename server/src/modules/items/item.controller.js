import { asyncHandler } from '../../utils/asyncHandler.js';
import * as itemService from './item.service.js';

export const listItems = asyncHandler(async (req, res) => {
  const result = await itemService.queryPublicItems(req.validatedQuery || req.query);
  res.json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

export const searchItems = asyncHandler(async (req, res) => {
  const result = await itemService.queryPublicItems(req.validatedQuery || req.query);
  res.json({
    success: true,
    data: result.items,
    pagination: result.pagination,
  });
});

export const getItemDetails = asyncHandler(async (req, res) => {
  const item = await itemService.getPublicItemByReference(req.params.reference);
  res.json({
    success: true,
    data: item,
  });
});

export const reportLostItem = asyncHandler(async (req, res) => {
  const result = await itemService.createLostReport(req.validatedBody, req.file);
  res.status(201).json({
    success: true,
    data: result,
  });
});

export const reportFoundItem = asyncHandler(async (req, res) => {
  const result = await itemService.createFoundReport(req.validatedBody, req.file);
  res.status(201).json({
    success: true,
    data: result,
  });
});
