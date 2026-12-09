import {
  createFoundItemSchema,
  createLostItemSchema,
  listItemsQuerySchema,
} from '../../server/src/modules/items/item.validation.js';
import { createClaimSchema } from '../../server/src/modules/claims/claim.validation.js';
import {
  ITEM_STATUSES,
  isValidStatusTransition,
} from '../../server/src/utils/constants.js';
import {
  generateClaimReference,
  generateItemReference,
  generateTrackingToken,
  hashTrackingToken,
  slugifyItemName,
  verifyTrackingToken,
} from '../../server/src/utils/referenceGenerator.js';
import {
  decryptSensitivePayload,
  encryptSensitivePayload,
  maskContactString,
} from '../../server/src/services/encryption.service.js';
import { detectImageType } from '../../server/src/services/storage.service.js';

describe('Foundly Unit Tests — Validation, References, Statuses, Encryption', () => {
  test('validates lost item submission and rejects invalid contact/short description', () => {
    const valid = createLostItemSchema.safeParse({
      itemName: 'Silver Laptop',
      category: 'Electronics',
      description: 'Left in central library second floor reading room near desk 12.',
      location: 'Main Public Library',
      lostOrFoundDate: '2026-11-28',
      contactName: 'Alex Mercer',
      contactDetails: 'alex.mercer@example.com',
      privateIdentifyingInfo: 'Serial ends in 94AB',
    });
    expect(valid.success).toBe(true);

    const invalid = createLostItemSchema.safeParse({
      itemName: 'A',
      category: 'Electronics',
      description: 'Short',
      location: 'L',
      lostOrFoundDate: 'not-a-date',
      contactName: 'X',
      contactDetails: 'invalid',
    });
    expect(invalid.success).toBe(false);
  });

  test('validates found item submission requires secret characteristics', () => {
    const missingSecret = createFoundItemSchema.safeParse({
      itemName: 'Leather Wallet',
      category: 'Wallets and money',
      description: 'Found near central train station ticket kiosk.',
      location: 'Central Station',
      lostOrFoundDate: '2026-11-29',
      contactName: 'Jordan',
      contactDetails: '+1 555-234-5678',
      secretCharacteristics: 'abc',
    });
    expect(missingSecret.success).toBe(false);
  });

  test('validates claim submission schema', () => {
    const validClaim = createClaimSchema.safeParse({
      claimantName: 'Taylor Brooks',
      contactDetails: 'taylor@example.com',
      identifyingCharacteristics: 'Contains blue student pass and hairline crack on corner.',
      supportingInformation: 'Lost around 4pm near platform 2.',
    });
    expect(validClaim.success).toBe(true);
  });

  test('validates query pagination defaults and bounds', () => {
    const parsed = listItemsQuerySchema.parse({});
    expect(parsed.page).toBe(1);
    expect(parsed.limit).toBe(12);
    expect(parsed.sort).toBe('newest');
  });

  test('generates unique references and timing-safe tracking secrets', () => {
    const ref1 = generateItemReference(new Date('2026-11-01T00:00:00Z'));
    const ref2 = generateItemReference(new Date('2026-11-01T00:00:00Z'));
    expect(ref1).toMatch(/^FND-2026-[A-Z2-9]{6}$/);
    expect(ref1).not.toBe(ref2);

    const claimRef = generateClaimReference(new Date('2026-11-01T00:00:00Z'));
    expect(claimRef).toMatch(/^CLM-2026-[A-Z2-9]{8}$/);

    const secret = generateTrackingToken();
    const hash = hashTrackingToken(secret);
    expect(verifyTrackingToken(secret, hash)).toBe(true);
    expect(verifyTrackingToken(`${secret}x`, hash)).toBe(false);

    expect(slugifyItemName('Dark Brown Wallet!', ref1)).toContain('dark-brown-wallet-');
  });

  test('enforces allowed item status state machine transitions', () => {
    expect(isValidStatusTransition(ITEM_STATUSES.FOUND, ITEM_STATUSES.CLAIM_PENDING)).toBe(true);
    expect(isValidStatusTransition(ITEM_STATUSES.CLAIM_PENDING, ITEM_STATUSES.CLAIM_APPROVED)).toBe(true);
    expect(isValidStatusTransition(ITEM_STATUSES.CLAIM_APPROVED, ITEM_STATUSES.RETURNED)).toBe(true);
    expect(isValidStatusTransition(ITEM_STATUSES.ARCHIVED, ITEM_STATUSES.FOUND)).toBe(false);
    expect(isValidStatusTransition(ITEM_STATUSES.RETURNED, ITEM_STATUSES.CLAIM_PENDING)).toBe(false);
  });

  test('encrypts and decrypts sensitive contact & claim payloads with AES-256-GCM', () => {
    const secretObj = { contactDetails: 'owner@example.com', notes: 'Engraved initials R.T.' };
    const cipher = encryptSensitivePayload(secretObj);
    expect(cipher).not.toContain('owner@example.com');
    const decrypted = decryptSensitivePayload(cipher);
    expect(decrypted).toEqual(secretObj);
    expect(maskContactString('owner@example.com')).toBe('ow***@example.com');
  });

  test('verifies magic-byte image headers and rejects disguised payloads', () => {
    const pngHeader = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(detectImageType(pngHeader)?.mime).toBe('image/png');

    const fakeScript = Buffer.from('<?php echo "evil"; ?>');
    expect(detectImageType(fakeScript)).toBeNull();
  });
});
