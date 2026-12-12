import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import multer from 'multer';
import { env } from '../config/env.js';
import { AppError } from '../utils/AppError.js';

export const uploadRoot = path.resolve(env.UPLOAD_DIR);
const avatarDir = path.join(uploadRoot, 'avatars');

export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) =>
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)
      ? cb(null, true)
      : cb(new AppError(400, 'Use a JPEG, PNG or WebP image.', 'INVALID_FILE')),
}).single('avatar');

// The declared mimetype is client-controlled, so check the real file signature too.
function detectType(buf) {
  if (buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  if (buf.length > 8 && buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buf.length > 12 && buf.subarray(0, 4).toString() === 'RIFF' && buf.subarray(8, 12).toString() === 'WEBP') return 'webp';
  return null;
}

/** Local-disk storage. Swap this for S3/Cloudinary in production by keeping the same two functions. */
export async function saveAvatar(file) {
  const ext = detectType(file.buffer);
  if (!ext) throw new AppError(400, 'That file is not a valid image.', 'INVALID_FILE');
  await fs.mkdir(avatarDir, { recursive: true });
  const filename = `${crypto.randomBytes(16).toString('hex')}.${ext}`;
  await fs.writeFile(path.join(avatarDir, filename), file.buffer);
  return `/uploads/avatars/${filename}`;
}

export async function deleteAvatar(url) {
  if (!url?.startsWith('/uploads/avatars/')) return;
  const file = path.join(avatarDir, path.basename(url));
  await fs.rm(file, { force: true }).catch(() => {});
}
