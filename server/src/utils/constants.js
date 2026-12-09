export const ITEM_CATEGORIES = [
  'Electronics',
  'Wallets and money',
  'Documents',
  'Bags',
  'Keys',
  'Jewellery',
  'Clothing',
  'Books',
  'Accessories',
  'Other',
];

export const REPORT_TYPES = {
  LOST: 'LOST',
  FOUND: 'FOUND',
};

export const ITEM_STATUSES = {
  LOST: 'LOST',
  FOUND: 'FOUND',
  CLAIM_PENDING: 'CLAIM_PENDING',
  CLAIM_APPROVED: 'CLAIM_APPROVED',
  RETURNED: 'RETURNED',
  ARCHIVED: 'ARCHIVED',
};

export const CLAIM_STATUSES = {
  SUBMITTED: 'SUBMITTED',
  UNDER_REVIEW: 'UNDER_REVIEW',
  APPROVED: 'APPROVED',
  REJECTED: 'REJECTED',
};

export const ALLOWED_STATUS_TRANSITIONS = {
  [ITEM_STATUSES.LOST]: [
    ITEM_STATUSES.CLAIM_PENDING,
    ITEM_STATUSES.RETURNED,
    ITEM_STATUSES.ARCHIVED,
  ],
  [ITEM_STATUSES.FOUND]: [
    ITEM_STATUSES.CLAIM_PENDING,
    ITEM_STATUSES.RETURNED,
    ITEM_STATUSES.ARCHIVED,
  ],
  [ITEM_STATUSES.CLAIM_PENDING]: [
    ITEM_STATUSES.FOUND,
    ITEM_STATUSES.LOST,
    ITEM_STATUSES.CLAIM_APPROVED,
    ITEM_STATUSES.RETURNED,
    ITEM_STATUSES.ARCHIVED,
  ],
  [ITEM_STATUSES.CLAIM_APPROVED]: [
    ITEM_STATUSES.RETURNED,
    ITEM_STATUSES.ARCHIVED,
  ],
  [ITEM_STATUSES.RETURNED]: [
    ITEM_STATUSES.ARCHIVED,
  ],
  [ITEM_STATUSES.ARCHIVED]: [],
};

export function isValidStatusTransition(currentStatus, nextStatus) {
  if (!currentStatus || !nextStatus) return false;
  if (currentStatus === nextStatus) return true;
  const allowed = ALLOWED_STATUS_TRANSITIONS[currentStatus] || [];
  return allowed.includes(nextStatus);
}
