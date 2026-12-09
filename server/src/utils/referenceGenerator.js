import crypto from 'crypto';

const ALPHANUMERIC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function randomTokenChars(length) {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += ALPHANUMERIC[bytes[i] % ALPHANUMERIC.length];
  }
  return out;
}

export function generateItemReference(date = new Date()) {
  const year = date.getUTCFullYear();
  return `FND-${year}-${randomTokenChars(6)}`;
}

export function generateClaimReference(date = new Date()) {
  const year = date.getUTCFullYear();
  return `CLM-${year}-${randomTokenChars(8)}`;
}

export function generateTrackingToken() {
  return `FNDSEC-${crypto.randomBytes(18).toString('base64url')}`;
}

export function hashTrackingToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

export function verifyTrackingToken(providedToken, expectedHash) {
  if (!providedToken || !expectedHash) return false;
  const candidateHash = hashTrackingToken(providedToken);
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (candidateBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, expectedBuf);
}

export function slugifyItemName(name, reference) {
  const base = String(name || 'item')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  const suffix = String(reference || randomTokenChars(4)).toLowerCase();
  return `${base || 'item'}-${suffix}`;
}
