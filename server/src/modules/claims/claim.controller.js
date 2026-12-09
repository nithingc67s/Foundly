import { asyncHandler } from '../../utils/asyncHandler.js';
import * as claimService from './claim.service.js';

export const createClaim = asyncHandler(async (req, res) => {
  const result = await claimService.submitClaim(req.params.reference, req.validatedBody);
  res.status(201).json({
    success: true,
    data: result,
  });
});
