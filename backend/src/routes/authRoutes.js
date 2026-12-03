import { Router } from 'express';

export function createAuthRoutes(authService, { authenticate }) {
  const router = Router();

  // POST /api/auth/register - Public registration creates student accounts only
  router.post('/register', async (req, res, next) => {
    try {
      const { name, fullName, email, password, studentId, phone, department } = req.body || {};
      const { user, token } = await authService.registerStudent({
        name: fullName || name,
        fullName: fullName || name,
        email,
        password,
        studentId,
        phone,
        department,
      });

      res.status(201).json({
        success: true,
        message: 'Account created successfully.',
        data: {
          user: user.toSafeJSON(),
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // POST /api/auth/login - Log in as Student, Staff, or Admin
  router.post('/login', async (req, res, next) => {
    try {
      const { email, password } = req.body || {};
      const { user, token } = await authService.login({ email, password });

      res.json({
        success: true,
        message: 'Logged in successfully.',
        data: {
          user: user.toSafeJSON(),
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  // POST /api/auth/reset-password - Request Supabase password reset email
  router.post('/reset-password', async (req, res, next) => {
    try {
      const { email, redirectTo } = req.body || {};
      if (typeof authService.requestPasswordReset === 'function') {
        await authService.requestPasswordReset({ email, redirectTo });
      }
      res.json({
        success: true,
        message: 'If an account exists for that email, a password reset link has been sent.',
      });
    } catch (error) {
      next(error);
    }
  });

  // GET /api/auth/me - Get currently authenticated user profile & role from DB
  router.get('/me', authenticate, (req, res) => {
    res.json({
      success: true,
      data: {
        user: req.user.toSafeJSON(),
      },
    });
  });

  return router;
}