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

export const ITEM_STATUSES = [
  'LOST',
  'FOUND',
  'CLAIM_PENDING',
  'CLAIM_APPROVED',
  'RETURNED',
  'ARCHIVED',
];

export const STATUS_LABELS = {
  LOST: 'Lost — Seeking Owner Info',
  FOUND: 'Found — Awaiting Claim',
  CLAIM_PENDING: 'Claim Pending Review',
  CLAIM_APPROVED: 'Claim Approved',
  RETURNED: 'Returned to Owner',
  ARCHIVED: 'Archived',
};

export const STATUS_SHORT_LABELS = {
  LOST: 'Lost',
  FOUND: 'Found',
  CLAIM_PENDING: 'Claim Pending',
  CLAIM_APPROVED: 'Claim Approved',
  RETURNED: 'Returned',
  ARCHIVED: 'Archived',
};

export const STATUS_TEXT_COLORS = {
  LOST: 'text-amber-700',
  FOUND: 'text-blue-700',
  CLAIM_PENDING: 'text-indigo-700',
  CLAIM_APPROVED: 'text-teal-700',
  RETURNED: 'text-emerald-700',
  ARCHIVED: 'text-slate-500',
};

export const CLAIM_STATUS_LABELS = {
  SUBMITTED: 'Submitted',
  UNDER_REVIEW: 'Under Review',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
};

export function formatShortDate(dateValue) {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatDateTime(dateValue) {
  if (!dateValue) return '—';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
