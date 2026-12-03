import { AppError } from '../utils/AppError.js';

/**
 * Verifies the Bearer JWT token (Supabase Auth JWT or legacy SQLite JWT)
 * and attaches the OOP User (Student/Staff/Admin) to req.user + req.accessToken.
 */
export function createAuthMiddleware(authService, { isSupabase = false } = {}) {
  async function authenticate(req, _res, next) {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new AppError('Authentication required. Please log in.', 401);
      }

      const token = authHeader.slice(7).trim();
      req.accessToken = token;

      if (isSupabase) {
        req.user = await authService.verifyAccessToken(token);
      } else {
        const payload = authService.verifyToken(token);
        req.user = authService.getUserById(payload.sub);
      }

      next();
    } catch (error) {
      next(error);
    }
  }

  function authorizeRoles(...allowedRoles) {
    return (req, _res, next) => {
      if (!req.user) {
        return next(new AppError('Authentication required.', 401));
      }
      if (!allowedRoles.includes(req.user.role)) {
        return next(
          new AppError('You do not have permission to perform this action.', 403)
        );
      }
      next();
    };
  }

  return { authenticate, authorizeRoles };
}