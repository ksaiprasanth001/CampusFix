import crypto from 'node:crypto';
import { AppError } from '../utils/AppError.js';

const MIME_TO_EXT = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
]);

const BUCKET_MAX_BYTES = {
  'issue-images': 5 * 1024 * 1024,
  'profile-images': 2 * 1024 * 1024,
};

export class SupabaseStorageService {
  #adminClient;

  constructor(supabaseClients) {
    this.#adminClient = supabaseClients.adminClient;
  }

  validateFile(file, bucket = 'issue-images') {
    if (!file) return;
    if (!MIME_TO_EXT.has(file.mimetype)) {
      throw new AppError('Only JPG, PNG, or WebP images are allowed.', 400, {
        image: 'Unsupported file format. Upload JPG, PNG, or WebP.',
      });
    }
    const maxBytes = BUCKET_MAX_BYTES[bucket] ?? 5 * 1024 * 1024;
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    if (file.size > maxBytes) {
      throw new AppError(`Image must be ${maxMb} MB or smaller.`, 400, {
        image: `Image must be ${maxMb} MB or smaller.`,
      });
    }
  }

  async uploadImage({ bucket, folder, userId, file, prefix = 'img' }) {
    this.validateFile(file, bucket);
    const targetFolder = folder || userId;
    const ext = MIME_TO_EXT.get(file.mimetype) || 'jpg';
    const objectPath = `${targetFolder}/${prefix}-${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;

    const { error } = await this.#adminClient.storage.from(bucket).upload(objectPath, file.buffer, {
      contentType: file.mimetype,
      upsert: bucket === 'profile-images',
    });

    if (error) {
      throw new AppError(`Failed to upload image to storage: ${error.message}`, 500);
    }

    return objectPath;
  }

  async createSignedUrl(bucket, pathOrUrl, expiresInSeconds = 3600) {
    if (!pathOrUrl) return null;
    if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
      return pathOrUrl;
    }

    const { data, error } = await this.#adminClient.storage
      .from(bucket)
      .createSignedUrl(pathOrUrl, expiresInSeconds);

    if (error || !data?.signedUrl) {
      return null;
    }
    return data.signedUrl;
  }
}