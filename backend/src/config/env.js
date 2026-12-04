import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

const isProduction = process.env.NODE_ENV === 'production';
const hasSupabase = Boolean(
  process.env.SUPABASE_URL &&
    process.env.SUPABASE_ANON_KEY &&
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

if (isProduction && !hasSupabase && !process.env.JWT_SECRET) {
  throw new Error('Configure Supabase env vars or JWT_SECRET in production.');
}

export const DEFAULT_CLIENT_URLS = [
  'http://localhost:5173',
  'https://campus-fix-rho-jade.vercel.app',
];

export function parseClientUrls(rawClientUrl = '') {
  const fromEnv = String(rawClientUrl)
    .split(',')
    .map((url) => url.trim().replace(/\/+$/, ''))
    .filter((url) => Boolean(url) && url !== '*');

  return Array.from(new Set([...DEFAULT_CLIENT_URLS, ...fromEnv]));
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_fallback_secret_not_for_production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  dbPath: process.env.DB_PATH
    ? path.resolve(backendRoot, process.env.DB_PATH)
    : path.join(backendRoot, 'data', 'campusfix.db'),
  supabaseUrl: (process.env.SUPABASE_URL || '').trim(),
  supabaseAnonKey: (process.env.SUPABASE_ANON_KEY || '').trim(),
  supabaseServiceRoleKey: (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim(),
  clientUrls: parseClientUrls(process.env.CLIENT_URL),
  uploadsDir: path.join(backendRoot, 'uploads'),
};