import { z } from 'zod';
import { ITEM_CATEGORIES, ITEM_STATUSES, REPORT_TYPES } from '../../utils/constants.js';

const contactStringSchema = z
  .string()
  .trim()
  .min(5, 'Contact email or phone number is required')
  .max(160, 'Contact details must be 160 characters or fewer')
  .refine(
    (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val) || /^[+]?[\d\s()-]{7,20}$/.test(val),
    'Provide a valid email address or phone number'
  );

export const createLostItemSchema = z.object({
  itemName: z.string().trim().min(2, 'Item name must be at least 2 characters').max(120),
  category: z.enum(ITEM_CATEGORIES),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  location: z.string().trim().min(2, 'Last known location is required').max(160),
  lostOrFoundDate: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Valid lost date is required'),
  contactName: z.string().trim().min(2, 'Contact name is required').max(100),
  contactDetails: contactStringSchema,
  privateIdentifyingInfo: z.string().trim().max(1000).optional().default(''),
});

export const createFoundItemSchema = z.object({
  itemName: z.string().trim().min(2, 'Item name must be at least 2 characters').max(120),
  category: z.enum(ITEM_CATEGORIES),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  location: z.string().trim().min(2, 'Found location is required').max(160),
  lostOrFoundDate: z.coerce.date().refine((d) => !Number.isNaN(d.getTime()), 'Valid found date is required'),
  contactName: z.string().trim().min(2, 'Finder name is required').max(100),
  contactDetails: contactStringSchema,
  secretCharacteristics: z
    .string()
    .trim()
    .min(5, 'Secret identifying characteristics help verify the true owner')
    .max(1000),
});

export const listItemsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  q: z.string().trim().max(120).optional(),
  category: z.enum(ITEM_CATEGORIES).optional(),
  reportType: z.enum([REPORT_TYPES.LOST, REPORT_TYPES.FOUND]).optional(),
  status: z.enum(Object.values(ITEM_STATUSES)).optional(),
  location: z.string().trim().max(120).optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  sort: z.enum(['newest', 'oldest', 'date_desc', 'date_asc']).default('newest'),
});
