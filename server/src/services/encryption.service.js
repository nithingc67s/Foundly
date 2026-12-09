import crypto from 'crypto';
import { env } from '../config/env.js';

function resolveKeyBuffer() {
  const hex = env.encryptionKeyHex;
  if (/^[0-9a-fA-F]{64}$/.test(hex)) {
    return Buffer.from(hex, 'hex');
  }
  return crypto.createHash('sha256').update(String(hex)).digest();
}

export function encryptSensitivePayload(payload) {
  const key = resolveKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const serialized = JSON.stringify(payload ?? {});
  const encrypted = Buffer.concat([cipher.update(serialized, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

export function decryptSensitivePayload(cipherText) {
  if (!cipherText || typeof cipherText !== 'string') return null;
  const parts = cipherText.split(':');
  if (parts.length !== 3) return null;
  try {
    const [ivHex, tagHex, dataHex] = parts;
    const key = resolveKeyBuffer();
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(tagHex, 'hex');
    const encrypted = Buffer.from(dataHex, 'hex');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]).toString('utf8');
    return JSON.parse(decrypted);
  } catch {
    return { unavailable: true, notice: 'Encrypted with a previous runtime key' };
  }
}

export function maskContactString(contact) {
  if (!contact || typeof contact !== 'string') return '***';
  const trimmed = contact.trim();
  if (trimmed.includes('@')) {
    const [local, domain] = trimmed.split('@');
    const visible = local.slice(0, 2);
    return `${visible}***@${domain}`;
  }
  if (trimmed.length <= 4) return '****';
  return `${trimmed.slice(0, 2)}••••${trimmed.slice(-2)}`;
}
