import express from 'express';
import cors from 'cors';
import { Database } from './config/database.js';
import { createSupabaseClients } from './config/supabase.js';
import { AuthService } from './services/AuthService.js';
import { IssueService } from './services/IssueService.js';
import { SupabaseStorageService } from './services/SupabaseStorageService.js';
import { SupabaseAuthService } from './services/SupabaseAuthService.js';
import { SupabaseIssueService } from './services/SupabaseIssueService.js';
import { createAuthMiddleware } from './middleware/authMiddleware.js';
import { createUploadMiddleware } from './middleware/uploadMiddleware.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';
import { AppError } from './utils/AppError.js';
import { createAuthRoutes } from './routes/authRoutes.js';
import { createIssueRoutes } from './routes/issueRoutes.js';
import { createProfileRoutes } from './routes/profileRoutes.js';
import { createNotificationRoutes } from './routes/notificationRoutes.js';
import { createAdminRoutes } from './routes/adminRoutes.js';

/**
 * Builds and configures the Express application with injected dependencies.
 * Uses Supabase (PostgreSQL + Auth + Storage) when configured via env,
 * and preserves SQLite mode for isolated local unit testing.
 */
export function createApp(config) {
  const app = express();
  const supabaseClients = createSupabaseClients(config);
  const isSupabase = supabaseClients.enabled;

  let database = null;
  let authService;
  let issueService;
  let storageService = null;

  if (isSupabase) {
    storageService = new SupabaseStorageService(supabaseClients);
    authService = new SupabaseAuthService(supabaseClients, storageService);
    issueService = new SupabaseIssueService(supabaseClients, storageService);
  } else {
    database = new Database(config.dbPath);
    authService = new AuthService(database, {
      jwtSecret: config.jwtSecret,
      jwtExpiresIn: config.jwtExpiresIn,
    });
    issueService = new IssueService(database);
  }

  const authMiddleware = createAuthMiddleware(authService, { isSupabase });
  const upload = createUploadMiddleware(config.uploadsDir, {
    useMemory: isSupabase,
    maxFileSizeBytes: 5 * 1024 * 1024,
  });
  const avatarUpload = createUploadMiddleware(config.uploadsDir, {
    useMemory: isSupabase,
    maxFileSizeBytes: 2 * 1024 * 1024,
  });

  const allowedOrigins = (config.clientUrls || []).map((url) => url.trim().replace(/\/+$/, ''));

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new AppError(`Origin ${origin} not allowed by CORS policy.`, 403));
      },
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: true,
      optionsSuccessStatus: 204,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  if (!isSupabase) {
    app.use('/uploads', express.static(config.uploadsDir));
  }

  app.get('/api/health', (_req, res) => {
    res.json({
      success: true,
      mode: isSupabase ? 'supabase' : 'sqlite',
      message: 'CampusFix API is running.',
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', createAuthRoutes(authService, authMiddleware));
  app.use(
    '/api/issues',
    createIssueRoutes(issueService, authMiddleware, upload, config.uploadsDir, {
      isSupabase,
      storageService,
    })
  );

  if (isSupabase) {
    app.use('/api/profile', createProfileRoutes(authService, storageService, authMiddleware, avatarUpload));
    app.use('/api/notifications', createNotificationRoutes(issueService, authMiddleware));
    app.use('/api/admin', createAdminRoutes(authService, issueService, authMiddleware));
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, database, authService, issueService, isSupabase };
}