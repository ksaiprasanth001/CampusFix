import { Router } from 'express';

export function createProfileRoutes(authService, storageService, { authenticate }, upload) {
  const router = Router();
  router.use(authenticate);

  router.get('/', (req, res) => {
    res.json({
      success: true,
      data: { user: req.user.toSafeJSON() },
    });
  });

  router.patch('/', upload.single('avatar'), async (req, res, next) => {
    try {
      const { fullName, studentId, phone, department } = req.body || {};
      let avatarPath;

      if (req.file && storageService) {
        avatarPath = await storageService.uploadImage({
          bucket: 'profile-images',
          userId: req.user.id,
          file: req.file,
          prefix: 'avatar',
        });
      }

      const updated = await authService.updateOwnProfile(req.user.id, {
        fullName,
        studentId,
        phone,
        department,
        avatarPath,
      });

      res.json({
        success: true,
        message: 'Profile updated successfully.',
        data: { user: updated.toSafeJSON() },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}