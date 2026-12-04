import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import { ISSUE_CATEGORIES, ISSUE_PRIORITIES, ISSUE_STATUSES } from '../models/Issue.js';
import { SUPABASE_PRIORITIES, SUPABASE_STATUSES } from '../services/SupabaseIssueService.js';

export function createIssueRoutes(
  issueService,
  { authenticate, authorizeRoles },
  upload,
  uploadsDir,
  { isSupabase = false, storageService = null } = {}
) {
  const router = Router();

  router.get('/meta', async (req, res, next) => {
    try {
      if (isSupabase) {
        const categories = await issueService.getCategories();
        return res.json({
          success: true,
          data: {
            categories: categories.map((c) => c.name),
            categoryItems: categories,
            statuses: SUPABASE_STATUSES,
            priorities: SUPABASE_PRIORITIES,
          },
        });
      }

      res.json({
        success: true,
        data: {
          categories: ISSUE_CATEGORIES,
          statuses: ISSUE_STATUSES,
          priorities: ISSUE_PRIORITIES,
        },
      });
    } catch (error) {
      next(error);
    }
  });

  router.use(authenticate);

  router.get('/stats', async (req, res, next) => {
    try {
      const stats = isSupabase
        ? await issueService.getStats(req.user, req.accessToken)
        : issueService.getStats(req.user);
      res.json({ success: true, data: stats });
    } catch (error) {
      next(error);
    }
  });

  router.get('/my', async (req, res, next) => {
    try {
      const { search, category, status, priority } = req.query;
      if (isSupabase) {
        const issues = await issueService.getIssuesForStudent(req.user.id, req.accessToken, {
          search,
          category,
          status,
          priority,
        });
        return res.json({ success: true, data: issues });
      }

      const issues = issueService.getIssuesForStudent(req.user.id, {
        search,
        category,
        status,
        priority,
      });
      res.json({
        success: true,
        data: issues.map((issue) => issue.toJSON()),
      });
    } catch (error) {
      next(error);
    }
  });

  router.get('/', authorizeRoles('staff', 'admin'), async (req, res, next) => {
    try {
      const { search, category, status, priority } = req.query;
      if (isSupabase) {
        const issues = await issueService.getAuthorizedIssues(req.user, req.accessToken, {
          search,
          category,
          status,
          priority,
        });
        return res.json({ success: true, data: issues });
      }

      const issues = issueService.getAllIssues({ search, category, status, priority });
      res.json({
        success: true,
        data: issues.map((issue) => issue.toJSON()),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/', authorizeRoles('student'), upload.single('image'), async (req, res, next) => {
    try {
      const {
        title,
        category,
        categoryId,
        building,
        locationBuilding,
        locationFloor,
        location,
        locationRoom,
        description,
        priority,
      } = req.body || {};

      if (isSupabase) {
        if (req.file && storageService) {
          storageService.validateFile(req.file);
        }

        let issue = await issueService.createIssue(req.user, req.accessToken, {
          title,
          category,
          categoryId,
          building,
          locationBuilding,
          locationFloor,
          location,
          locationRoom,
          description,
          priority,
          imagePath: null,
        });

        if (req.file && storageService) {
          const imagePath = await storageService.uploadImage({
            bucket: 'issue-images',
            folder: issue.id,
            file: req.file,
            prefix: 'issue',
          });
          issue = await issueService.attachIssueImage(issue.id, imagePath);
        }

        return res.status(201).json({
          success: true,
          message: 'Complaint submitted successfully.',
          data: issue,
        });
      }

      const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;
      const issue = issueService.createIssue(req.user, {
        title,
        category,
        building,
        location,
        description,
        priority,
        imageUrl,
      });

      res.status(201).json({
        success: true,
        message: 'Complaint submitted successfully.',
        data: issue.toJSON(),
      });
    } catch (error) {
      if (req.file?.path) {
        fs.unlink(req.file.path, () => {});
      }
      next(error);
    }
  });

  router.get('/:id/image-url', async (req, res, next) => {
    try {
      if (isSupabase) {
        const result = await issueService.getIssueImageUrl(req.params.id, req.accessToken);
        return res.json({ success: true, data: result });
      }
      const issue = issueService.getIssueById(req.params.id, req.user);
      res.json({ success: true, data: { imageUrl: issue.imageUrl || null } });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:id', async (req, res, next) => {
    try {
      if (isSupabase) {
        const issue = await issueService.getIssueById(req.params.id, req.user, req.accessToken);
        return res.json({ success: true, data: issue });
      }

      const issue = issueService.getIssueById(req.params.id, req.user);
      res.json({
        success: true,
        data: issue.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/assign', authorizeRoles('admin'), async (req, res, next) => {
    try {
      const { assignedTo, department, dueDate, notes } = req.body || {};
      const updated = await issueService.assignIssue(
        req.params.id,
        { assignedTo, department, dueDate, notes },
        req.user,
        req.accessToken
      );
      res.json({
        success: true,
        message: 'Issue assigned successfully.',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:id/status', authorizeRoles('staff', 'admin'), async (req, res, next) => {
    try {
      const { status, priority, internalNotes, resolutionNotes, comment } = req.body || {};
      if (isSupabase) {
        const updated = await issueService.updateIssueStatus(
          req.params.id,
          { status, priority, internalNotes, resolutionNotes, comment },
          req.user,
          req.accessToken
        );
        return res.json({
          success: true,
          message: `Complaint status updated to "${updated.status}".`,
          data: updated,
        });
      }

      const updated = issueService.updateIssueStatus(
        req.params.id,
        { status, priority, resolutionNotes },
        req.user
      );
      res.json({
        success: true,
        message: `Complaint status updated to "${updated.status}".`,
        data: updated.toJSON(),
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/reopen', authorizeRoles('student'), async (req, res, next) => {
    try {
      const { comment } = req.body || {};
      const updated = await issueService.reopenIssue(
        req.params.id,
        { comment },
        req.user,
        req.accessToken
      );
      res.json({
        success: true,
        message: 'Issue reopened successfully.',
        data: updated,
      });
    } catch (error) {
      next(error);
    }
  });

  router.post('/:id/feedback', authorizeRoles('student'), async (req, res, next) => {
    try {
      const { rating, comment } = req.body || {};
      const created = await issueService.submitFeedback(
        req.params.id,
        { rating, comment },
        req.user,
        req.accessToken
      );
      res.status(201).json({
        success: true,
        message: 'Thank you for your feedback!',
        data: created,
      });
    } catch (error) {
      next(error);
    }
  });

  router.delete('/:id', async (req, res, next) => {
    try {
      if (isSupabase) {
        const result = await issueService.deleteIssue(req.params.id, req.user, req.accessToken);
        return res.json({
          success: true,
          message: 'Complaint deleted successfully.',
          data: result,
        });
      }

      const { deletedId, imageUrl } = issueService.deleteIssue(req.params.id, req.user);
      if (imageUrl && imageUrl.startsWith('/uploads/')) {
        const filename = path.basename(imageUrl);
        fs.unlink(path.join(uploadsDir, filename), () => {});
      }

      res.json({
        success: true,
        message: 'Complaint deleted successfully.',
        data: { deletedId },
      });
    } catch (error) {
      next(error);
    }
  });

  return router;
}