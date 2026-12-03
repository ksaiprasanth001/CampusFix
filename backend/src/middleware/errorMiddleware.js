import multer from 'multer';
import { AppError } from '../utils/AppError.js';

export function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      const isProfileUpload = req.originalUrl?.includes('/profile') || err.field === 'avatar';
      const limitLabel = isProfileUpload ? '2 MB' : '5 MB';
      return res.status(400).json({
        success: false,
        message: `Image file size must be ${limitLabel} or less.`,
        errors: { image: `Image exceeds the ${limitLabel} size limit.` },
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message,
    });
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.errors ? { errors: err.errors } : {}),
    });
  }

  console.error('Unhandled server error:', err);
  return res.status(500).json({
    success: false,
    message: 'An unexpected server error occurred. Please try again later.',
  });
}
