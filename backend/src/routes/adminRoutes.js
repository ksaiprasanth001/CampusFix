import { Router } from 'express';

export function createAdminRoutes(authService, issueService, { authenticate, authorizeRoles }) {
  const router = Router();
  router.use(authenticate);
  router.use(authorizeRoles('admin'));

  router.get('/users', async (req, res, next) => {
    try {
      const users = await authService.listUsers({ role: req.query.role });
      res.json({ success: true, data: users });
    } catch (error) {
      next(error);
    }
  });

  router.post('/users', async (req, res, next) => {
    try {
      const { fullName, email, password, role, department, phone } = req.body || {};
      const created = await authService.createStaffOrAdmin({
        fullName,
        email,
        password,
        role,
        department,
        phone,
      });
      res.status(201).json({
        success: true,
        message: `${role === 'admin' ? 'Admin' : 'Staff'} account created successfully.`,
        data: created,
      });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/users/:id', async (req, res, next) => {
    try {
      const { role, department } = req.body || {};
      const updated = await authService.updateUserRoleAndDepartment(req.params.id, {
        role,
        department,
      });
      res.json({
        success: true,
        message: 'User permissions updated.',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/analytics', async (req, res, next) => {
    try {
      const analytics = await issueService.getAdminAnalytics(req.accessToken);
      res.json({ success: true, data: analytics });
    } catch (error) {
      next(error);
    }
  });

  router.post('/categories', async (req, res, next) => {
    try {
      const { name, description } = req.body || {};
      const created = await issueService.createCategory({ name, description }, req.accessToken);
      res.status(201).json({ success: true, message: 'Category created.', data: created });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/categories/:id', async (req, res, next) => {
    try {
      const result = await issueService.deleteCategory(req.params.id, req.accessToken);
      res.json({ success: true, message: 'Category deleted.', data: result });
    } catch (error) {
      next(error);
    }
  });

  router.post('/notifications', async (req, res, next) => {
    try {
      const { userId, title, message, issueId } = req.body || {};
      const created = await issueService.sendNotification(
        { userId, title, message, issueId },
        req.accessToken
      );
      res.status(201).json({ success: true, message: 'Notification sent.', data: created });
    } catch (error) {
      next(error);
    }
  });

  return router;
}