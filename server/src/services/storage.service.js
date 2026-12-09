import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { PutObjectCommand, DeleteObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/AppError.js';

const UPLOADS_BASE_DIR = path.resolve(process.cwd(), 'server', 'uploads');

let s3Client = null;
function getS3Client() {
  if (!env.aws.s3Bucket) return null;
  if (!s3Client) {
    s3Client = new S3Client({ region: env.aws.region });
  }
  return s3Client;
}

const IMAGE_SIGNATURES = [
  { ext: '.jpg', mime: 'image/jpeg', check: (b) => b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  {
    ext: '.png',
    mime: 'image/png',
    check: (b) =>
      b.length >= 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47 &&
      b[4] === 0x0d &&
      b[5] === 0x0a &&
      b[6] === 0x1a &&
      b[7] === 0x0a,
  },
  {
    ext: '.webp',
    mime: 'image/webp',
    check: (b) =>
      b.length >= 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

export function detectImageType(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) {
    return null;
  }
  return IMAGE_SIGNATURES.find((sig) => sig.check(buffer)) || null;
}

export async function uploadItemImage(file) {
  if (!file) return null;

  const detected = detectImageType(file.buffer);
  if (!detected) {
    throw new AppError(
      'Uploaded file must be a valid JPEG, PNG, or WEBP image',
      400,
      'INVALID_IMAGE_FILE'
    );
  }

  const randomName = `${crypto.randomUUID()}${detected.ext}`;
  const key = `items/${randomName}`;

  const client = getS3Client();
  if (client && env.aws.s3Bucket) {
    await client.send(
      new PutObjectCommand({
        Bucket: env.aws.s3Bucket,
        Key: key,
        Body: file.buffer,
        ContentType: detected.mime,
        CacheControl: 'public, max-age=31536000, immutable',
      })
    );

    const baseUrl = env.aws.s3PublicBaseUrl
      ? env.aws.s3PublicBaseUrl.replace(/\/+$/, '')
      : `https://${env.aws.s3Bucket}.s3.${env.aws.region}.amazonaws.com`;

    return {
      imageKey: key,
      publicImageUrl: `${baseUrl}/${key}`,
    };
  }

  fs.mkdirSync(UPLOADS_BASE_DIR, { recursive: true });
  const destination = path.resolve(UPLOADS_BASE_DIR, randomName);
  if (!destination.startsWith(UPLOADS_BASE_DIR + path.sep)) {
    throw new AppError('Invalid upload path', 400, 'INVALID_UPLOAD_PATH');
  }

  await fs.promises.writeFile(destination, file.buffer);
  return {
    imageKey: key,
    publicImageUrl: `/uploads/${randomName}`,
  };
}

export async function deleteUploadedImage(imageKey) {
  if (!imageKey) return;
  const client = getS3Client();
  if (client && env.aws.s3Bucket) {
    try {
      await client.send(
        new DeleteObjectCommand({
          Bucket: env.aws.s3Bucket,
          Key: imageKey,
        })
      );
    } catch (err) {
      logger.warn('Failed to delete image from S3', { imageKey, error: err.message });
    }
    return;
  }

  const filename = path.basename(imageKey);
  const target = path.resolve(UPLOADS_BASE_DIR, filename);
  if (target.startsWith(UPLOADS_BASE_DIR + path.sep) && fs.existsSync(target)) {
    await fs.promises.unlink(target);
  }
}

export async function listOrphanedLocalUploads(maxAgeHours = 24, activeImageKeys = new Set()) {
  if (!fs.existsSync(UPLOADS_BASE_DIR)) return [];
  const entries = await fs.promises.readdir(UPLOADS_BASE_DIR, { withFileTypes: true });
  const cutoff = Date.now() - maxAgeHours * 60 * 60 * 1000;
  const removed = [];

  for (const entry of entries) {
    if (!entry.isFile() || entry.name === '.gitkeep') continue;
    const key = `items/${entry.name}`;
    if (activeImageKeys.has(key)) continue;
    const filePath = path.resolve(UPLOADS_BASE_DIR, entry.name);
    if (!filePath.startsWith(UPLOADS_BASE_DIR + path.sep)) continue;
    const stats = await fs.promises.stat(filePath);
    if (stats.mtimeMs < cutoff) {
      await fs.promises.unlink(filePath);
      removed.push(key);
    }
  }
  return removed;
}

export function getUploadsBaseDir() {
  fs.mkdirSync(UPLOADS_BASE_DIR, { recursive: true });
  return UPLOADS_BASE_DIR;
}
