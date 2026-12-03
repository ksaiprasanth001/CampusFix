import { Router } from 'express';

export function createNotificationRoutes(issueService, { authenticate }) {
  const router = Router();
  router.use(authenticate);

  router.get('/', async (req, res, next) => {
    try {
      const notifications = await issueService.getNotifications(req.user.id, req.accessToken);
      res.json({ success: true, data: notifications });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/read', async (req, res, next) => {
    try {
      const updated = await issueService.markNotificationRead(
        req.params.id,
        req.user.id,
        req.accessToken
      );
      res.json({ success: true, data: updated });
    } catch (error) {
      next(error);
    }
  });

  return router;
}