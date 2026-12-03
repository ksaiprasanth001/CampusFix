import crypto from 'node:crypto';
import { AppError } from '../utils/AppError.js';

const MIME_TO_EXT = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
  ['image/webp', 'webp'],
  ['image/gif', 'gif'],
]);

const MAX_FILE_BYTES = 5 * 1024 * 1024;

export class SupabaseStorageService {
  #adminClient;

  constructor(supabaseClients) {
    this.#adminClient = supabaseClients.adminClient;
  }

  validateFile(file) {
    if (!file) return;
    if (!MIME_TO_EXT.has(file.mimetype)) {
      throw new AppError('Only JPG, PNG, WebP, or GIF images are allowed.', 400, {
        image: 'Unsupported file format. Upload JPG, PNG, WebP, or GIF.',
      });
    }
    if (file.size > MAX_FILE_BYTES) {
      throw new AppError('Image must be 5 MB or smaller.', 400, {
        image: 'Image must be 5 MB or smaller.',
      });
    }
  }

  async uploadImage({ bucket, folder, userId, file, prefix = 'img' }) {
    this.validateFile(file);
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