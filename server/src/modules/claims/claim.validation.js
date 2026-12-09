import { z } from 'zod';

export const createClaimSchema = z.object({
  claimantName: z.string().trim().min(2, 'Your full name is required').max(100),
  contactDetails: z
    .string()
    .trim()
    .min(5, 'A contact email or phone number is required')
    .max(160)
    .refine(
      (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || /^[+]?[\d\s()-]{7,20}$/.test(val),
      'Provide a valid email address or phone number'
    ),
  identifyingCharacteristics: z
    .string()
    .trim()
    .min(12, 'Please describe specific identifying characteristics (at least 12 characters)')
    .max(2000),
  supportingInformation: z.string().trim().max(1500).optional().default(''),
});
