import { Item } from '../modules/items/item.model.js';
import { Location } from '../modules/locations/location.model.js';
import { Category } from '../modules/moderation/category.model.js';
import { Claim } from '../modules/claims/claim.model.js';
import { encryptSensitivePayload } from '../services/encryption.service.js';
import {
  generateClaimReference,
  generateTrackingToken,
  hashTrackingToken,
  slugifyItemName,
} from '../utils/referenceGenerator.js';
import { CLAIM_STATUSES, ITEM_CATEGORIES, ITEM_STATUSES, REPORT_TYPES } from '../utils/constants.js';
import { connectDatabase, disconnectDatabase } from '../config/database.js';
import { logger } from '../config/logger.js';

const SEED_LOCATIONS = [
  { locationName: 'Central Transit Station', city: 'Seattle', state: 'WA', country: 'United States' },
  { locationName: 'Main Public Library', city: 'Seattle', state: 'WA', country: 'United States' },
  { locationName: 'Northgate Terminal Concourse B', city: 'Seattle', state: 'WA', country: 'United States' },
  { locationName: 'Civic Community Center', city: 'Portland', state: 'OR', country: 'United States' },
  { locationName: 'University Science Quad', city: 'Seattle', state: 'WA', country: 'United States' },
  { locationName: 'Harbor Ferry Terminal', city: 'Seattle', state: 'WA', country: 'United States' },
];

const SEED_ITEMS = [
  {
    itemReference: 'FND-2026-WAL841',
    itemName: 'Dark Brown Leather Bifold Wallet',
    category: 'Wallets and money',
    description:
      'Found on a stone bench near the south escalator inside Central Transit Station. Contains transit pass and several cards; no cash visible.',
    reportType: REPORT_TYPES.FOUND,
    location: 'Central Transit Station, Seattle',
    lostOrFoundDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    publicImageUrl: '/src/assets/images/item_leather_wallet_1796221524619.jpg',
    status: ITEM_STATUSES.FOUND,
    contactName: 'Station Security Desk',
    contactDetails: 'lostdesk@centraltransit.example',
    secretCharacteristics: 'Embossed Soren & Co stamp on bottom right; blue library card inside.',
  },
  {
    itemReference: 'FND-2026-AUD219',
    itemName: 'Matte Navy Wireless Over-Ear Headphones',
    category: 'Electronics',
    description:
      'Left on the third-floor reading table at the Main Public Library near the east windows. Fabric ear cushions, USB-C charging port.',
    reportType: REPORT_TYPES.FOUND,
    location: 'Main Public Library, Seattle',
    lostOrFoundDate: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
    publicImageUrl: '/src/assets/images/item_wireless_headphones_1796221524908.jpg',
    status: ITEM_STATUSES.CLAIM_PENDING,
    contactName: 'Library Front Desk',
    contactDetails: 'circulation@mainlibrary.example',
    secretCharacteristics: 'Small scratch on left hinge and custom Bluetooth device name.',
  },
  {
    itemReference: 'FND-2026-KEY504',
    itemName: 'Brass House Keys on Navy Leather Fob',
    category: 'Keys',
    description:
      'Two brass Yale keys attached to a stitched navy leather fob with a brass rivet. Turned in at the Civic Community Center reception.',
    reportType: REPORT_TYPES.FOUND,
    location: 'Civic Community Center, Portland',
    lostOrFoundDate: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
    publicImageUrl: '/src/assets/images/item_brass_keys_1796221525442.jpg',
    status: ITEM_STATUSES.FOUND,
    contactName: 'Civic Reception',
    contactDetails: 'reception@civiccenter.example',
    secretCharacteristics: 'Key stamped 142 and second brass key marked 7.',
  },
  {
    itemReference: 'FND-2026-BAG732',
    itemName: 'Deep Navy Canvas Commuter Backpack',
    category: 'Bags',
    description:
      'Lost my navy canvas backpack with brown leather handle trim and insulated steel bottle in the side pocket between Gate 4 and the ferry boarding ramp.',
    reportType: REPORT_TYPES.LOST,
    location: 'Harbor Ferry Terminal, Seattle',
    lostOrFoundDate: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
    publicImageUrl: '/src/assets/images/item_canvas_backpack_1796221525941.jpg',
    status: ITEM_STATUSES.LOST,
    contactName: 'Maya Lin',
    contactDetails: 'maya.lin@community.example',
    secretCharacteristics: 'Contains silver 14-inch laptop sleeve and green spiral notebook.',
  },
  {
    itemReference: 'FND-2026-DOC918',
    itemName: 'Passport Cover & Boarding Folder',
    category: 'Documents',
    description:
      'Lost a slim charcoal document folder near Northgate Terminal Concourse B seating area around 8:30 AM.',
    reportType: REPORT_TYPES.LOST,
    location: 'Northgate Terminal Concourse B, Seattle',
    lostOrFoundDate: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
    publicImageUrl: null,
    status: ITEM_STATUSES.LOST,
    contactName: 'Daniel Okafor',
    contactDetails: 'd.okafor@community.example',
    secretCharacteristics: 'Contains luggage claim tag ending in 8841.',
  },
  {
    itemReference: 'FND-2026-ELC605',
    itemName: 'Silver E-Reader in Slate Folio Case',
    category: 'Electronics',
    description:
      'Found on a lecture hall desk in the University Science Quad and successfully verified and returned to its owner.',
    reportType: REPORT_TYPES.FOUND,
    location: 'University Science Quad, Seattle',
    lostOrFoundDate: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000),
    publicImageUrl: null,
    status: ITEM_STATUSES.RETURNED,
    contactName: 'Campus Lost & Found',
    contactDetails: 'campusdesk@university.example',
    secretCharacteristics: 'Lock screen displays owner initials K.M.',
  },
];

export async function seedInitialDataIfEmpty() {
  const existingCount = await Item.countDocuments();
  if (existingCount > 0) {
    return { seeded: false, count: existingCount };
  }

  for (const name of ITEM_CATEGORIES) {
    await Category.updateOne(
      { name },
      { $setOnInsert: { name, description: `${name} community listings`, isActive: true } },
      { upsert: true }
    );
  }

  for (const loc of SEED_LOCATIONS) {
    await Location.updateOne(
      { locationName: loc.locationName, city: loc.city },
      { $setOnInsert: loc },
      { upsert: true }
    );
  }

  const createdItems = [];
  for (const entry of SEED_ITEMS) {
    const token = generateTrackingToken();
    const doc = await Item.create({
      itemReference: entry.itemReference,
      itemName: entry.itemName,
      slug: slugifyItemName(entry.itemName, entry.itemReference),
      category: entry.category,
      description: entry.description,
      reportType: entry.reportType,
      location: entry.location,
      lostOrFoundDate: entry.lostOrFoundDate,
      publicImageUrl: entry.publicImageUrl,
      status: entry.status,
      contactName: entry.contactName,
      encryptedContactDetails: encryptSensitivePayload({
        contactName: entry.contactName,
        contactDetails: entry.contactDetails,
      }),
      privateVerificationData: encryptSensitivePayload({
        secretCharacteristics: entry.secretCharacteristics,
      }),
      trackingTokenHash: hashTrackingToken(token),
    });
    createdItems.push(doc);
  }

  const headphonesItem = createdItems.find((i) => i.itemReference === 'FND-2026-AUD219');
  if (headphonesItem) {
    await Claim.create({
      claimReference: generateClaimReference(),
      itemId: headphonesItem._id,
      itemReference: headphonesItem.itemReference,
      claimantName: 'Jordan Vance',
      encryptedContactDetails: encryptSensitivePayload({
        claimantName: 'Jordan Vance',
        contactDetails: 'jordan.v@community.example',
      }),
      encryptedVerificationAnswers: encryptSensitivePayload({
        identifyingCharacteristics: 'Scuff mark on the left metal hinge, pairs as Jordan-ANC.',
        supportingInformation: 'Was studying on the 3rd floor Tuesday afternoon.',
      }),
      claimStatus: CLAIM_STATUSES.UNDER_REVIEW,
      submittedAt: new Date(Date.now() - 12 * 60 * 60 * 1000),
    });
  }

  const returnedItem = createdItems.find((i) => i.itemReference === 'FND-2026-ELC605');
  if (returnedItem) {
    await Claim.create({
      claimReference: generateClaimReference(),
      itemId: returnedItem._id,
      itemReference: returnedItem.itemReference,
      claimantName: 'Kira Morales',
      encryptedContactDetails: encryptSensitivePayload({
        claimantName: 'Kira Morales',
        contactDetails: 'kira.m@university.example',
      }),
      encryptedVerificationAnswers: encryptSensitivePayload({
        identifyingCharacteristics: 'Lock screen initials K.M. and physics textbook PDF loaded.',
        supportingInformation: 'Student ID verified at campus desk.',
      }),
      claimStatus: CLAIM_STATUSES.APPROVED,
      submittedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
      reviewedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      reviewNotes: 'Verified student ID and device serial.',
      reviewedBy: 'Campus Lost & Found',
    });
  }

  logger.info('Seeded initial Foundly community dataset into MongoDB', {
    items: createdItems.length,
  });
  return { seeded: true, count: createdItems.length };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  connectDatabase()
    .then(() => seedInitialDataIfEmpty())
    .then(() => disconnectDatabase())
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed script failed:', err);
      process.exit(1);
    });
}
