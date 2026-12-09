import { Item } from './item.model.js';
import { Location } from '../locations/location.model.js';
import { ITEM_STATUSES, REPORT_TYPES } from '../../utils/constants.js';
import {
  generateItemReference,
  generateTrackingToken,
  hashTrackingToken,
  slugifyItemName,
} from '../../utils/referenceGenerator.js';
import { encryptSensitivePayload } from '../../services/encryption.service.js';
import { uploadItemImage } from '../../services/storage.service.js';
import { dispatchNotificationEvent } from '../../services/notification.service.js';
import { reportSubmissionsCounter } from '../../config/metrics.js';
import { AppError } from '../../utils/AppError.js';

export function toPublicItemDto(itemDoc) {
  return {
    itemReference: itemDoc.itemReference,
    itemName: itemDoc.itemName,
    slug: itemDoc.slug,
    category: itemDoc.category,
    description: itemDoc.description,
    reportType: itemDoc.reportType,
    location: itemDoc.location,
    lostOrFoundDate: itemDoc.lostOrFoundDate,
    publicImageUrl: itemDoc.publicImageUrl || null,
    status: itemDoc.status,
    createdAt: itemDoc.createdAt,
    updatedAt: itemDoc.updatedAt,
  };
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function createUniqueItemReference() {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const candidate = generateItemReference();
    const existing = await Item.exists({ itemReference: candidate });
    if (!existing) return candidate;
  }
  throw new AppError('Unable to generate unique item reference', 500, 'REFERENCE_GENERATION_FAILED');
}

async function ensureLocationRecorded(locationText) {
  const parts = locationText.split(',').map((p) => p.trim()).filter(Boolean);
  const locationName = parts[0] || locationText.trim();
  const city = parts[1] || 'Metro Area';
  const country = parts[2] || 'Public Registry';

  try {
    await Location.updateOne(
      { locationName, city },
      { $setOnInsert: { locationName, city, state: '', country } },
      { upsert: true }
    );
  } catch {
    // Ignore concurrent duplicate upsert race
  }
}

export async function createLostReport(payload, file) {
  const itemReference = await createUniqueItemReference();
  const trackingToken = generateTrackingToken();
  const trackingTokenHash = hashTrackingToken(trackingToken);

  let uploaded = null;
  if (file) {
    uploaded = await uploadItemImage(file);
  }

  const item = await Item.create({
    itemReference,
    itemName: payload.itemName,
    slug: slugifyItemName(payload.itemName, itemReference),
    category: payload.category,
    description: payload.description,
    reportType: REPORT_TYPES.LOST,
    location: payload.location,
    lostOrFoundDate: payload.lostOrFoundDate,
    imageKey: uploaded?.imageKey || null,
    publicImageUrl: uploaded?.publicImageUrl || null,
    status: ITEM_STATUSES.LOST,
    contactName: payload.contactName,
    encryptedContactDetails: encryptSensitivePayload({
      contactName: payload.contactName,
      contactDetails: payload.contactDetails,
    }),
    privateVerificationData: payload.privateIdentifyingInfo
      ? encryptSensitivePayload({ notes: payload.privateIdentifyingInfo })
      : null,
    trackingTokenHash,
  });

  await ensureLocationRecorded(payload.location);
  reportSubmissionsCounter.inc({ report_type: REPORT_TYPES.LOST, category: payload.category });
  await dispatchNotificationEvent('ITEM_REPORTED', { itemReference });

  return {
    item: toPublicItemDto(item),
    itemReference: item.itemReference,
    trackingToken,
  };
}

export async function createFoundReport(payload, file) {
  const itemReference = await createUniqueItemReference();
  const trackingToken = generateTrackingToken();
  const trackingTokenHash = hashTrackingToken(trackingToken);

  let uploaded = null;
  if (file) {
    uploaded = await uploadItemImage(file);
  }

  const item = await Item.create({
    itemReference,
    itemName: payload.itemName,
    slug: slugifyItemName(payload.itemName, itemReference),
    category: payload.category,
    description: payload.description,
    reportType: REPORT_TYPES.FOUND,
    location: payload.location,
    lostOrFoundDate: payload.lostOrFoundDate,
    imageKey: uploaded?.imageKey || null,
    publicImageUrl: uploaded?.publicImageUrl || null,
    status: ITEM_STATUSES.FOUND,
    contactName: payload.contactName,
    encryptedContactDetails: encryptSensitivePayload({
      contactName: payload.contactName,
      contactDetails: payload.contactDetails,
    }),
    privateVerificationData: encryptSensitivePayload({
      secretCharacteristics: payload.secretCharacteristics,
    }),
    trackingTokenHash,
  });

  await ensureLocationRecorded(payload.location);
  reportSubmissionsCounter.inc({ report_type: REPORT_TYPES.FOUND, category: payload.category });
  await dispatchNotificationEvent('ITEM_REPORTED', { itemReference });

  return {
    item: toPublicItemDto(item),
    itemReference: item.itemReference,
    trackingToken,
  };
}

export async function queryPublicItems(query) {
  const {
    page = 1,
    limit = 12,
    q,
    category,
    reportType,
    status,
    location,
    dateFrom,
    dateTo,
    sort = 'newest',
  } = query;

  const filter = {
    isFlaggedSpam: { $ne: true },
  };

  if (status) {
    filter.status = status;
  } else {
    filter.status = { $ne: ITEM_STATUSES.ARCHIVED };
  }

  if (category) filter.category = category;
  if (reportType) filter.reportType = reportType;
  if (location) {
    filter.location = { $regex: escapeRegex(location), $options: 'i' };
  }

  if (dateFrom || dateTo) {
    filter.lostOrFoundDate = {};
    if (dateFrom) filter.lostOrFoundDate.$gte = dateFrom;
    if (dateTo) filter.lostOrFoundDate.$lte = dateTo;
  }

  if (q && q.trim()) {
    const safeRegex = new RegExp(escapeRegex(q.trim()), 'i');
    filter.$or = [
      { itemName: safeRegex },
      { description: safeRegex },
      { category: safeRegex },
      { location: safeRegex },
      { itemReference: safeRegex },
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    date_desc: { lostOrFoundDate: -1 },
    date_asc: { lostOrFoundDate: 1 },
  };
  const sortOrder = sortMap[sort] || sortMap.newest;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Item.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),
    Item.countDocuments(filter),
  ]);

  return {
    items: items.map(toPublicItemDto),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}

export async function getPublicItemByReference(reference) {
  const normalizedRef = String(reference || '').trim().toUpperCase();
  const item = await Item.findOne({
    itemReference: normalizedRef,
    isFlaggedSpam: { $ne: true },
  }).lean();

  if (!item) {
    throw new AppError('Item report not found', 404, 'ITEM_NOT_FOUND');
  }

  return toPublicItemDto(item);
}
