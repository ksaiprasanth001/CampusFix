import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import { AppError } from '../utils/AppError.js';

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
]);

function imageFileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new AppError('Only JPG, PNG, or WebP images are allowed.', 400, {
        image: 'Unsupported file format. Upload JPG, PNG, or WebP.',
      })
    );
  }
  cb(null, true);
}

export function createUploadMiddleware(
  uploadsDir,
  { useMemory = false, maxFileSizeBytes = 5 * 1024 * 1024 } = {}
) {
  if (useMemory) {
    return multer({
      storage: multer.memoryStorage(),
      fileFilter: imageFileFilter,
      limits: { fileSize: maxFileSizeBytes },
    });
  }

  fs.mkdirSync(uploadsDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (_req, _file, cb) => {
      cb(null, uploadsDir);
    },
    filename: (_req, file, cb) => {
      const ext = ALLOWED_MIME_TYPES.get(file.mimetype) || '.jpg';
      const uniqueName = `issue-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, uniqueName);
    },
  });

  return multer({
    storage,
    fileFilter: imageFileFilter,
    limits: { fileSize: maxFileSizeBytes },
  });
}