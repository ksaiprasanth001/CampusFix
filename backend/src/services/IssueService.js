import {
  Issue,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  VALID_ISSUE_CATEGORIES,
} from '../models/Issue.js';
import { AppError } from '../utils/AppError.js';

/**
 * IssueService (OOP Service Layer)
 * Abstracts all complaint CRUD operations, filtering, statistics, and authorization checks.
 */
export class IssueService {
  #db;

  constructor(database) {
    this.#db = database;
  }

  createIssue(
    currentUser,
    { title, category, building = '', location, description, priority = 'medium', imageUrl = null }
  ) {
    const { isValid, errors } = Issue.validateCreateInput({
      title,
      category,
      building,
      location,
      description,
      priority,
    });

    if (!isValid) {
      throw new AppError('Validation failed. Please fix the highlighted fields.', 400, errors);
    }

    const cleanBuilding = typeof building === 'string' ? building.trim() : '';
    const cleanPriority = ISSUE_PRIORITIES.includes(priority) ? priority : 'medium';

    const result = this.#db
      .prepare(
        `INSERT INTO issues (user_id, title, category, building, location, description, image_url, status, priority)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'Open', ?)`
      )
      .run(
        currentUser.id,
        title.trim(),
        category,
        cleanBuilding,
        location.trim(),
        description.trim(),
        imageUrl,
        cleanPriority
      );

    return this.getIssueById(Number(result.lastInsertRowid), currentUser);
  }

  getIssuesForStudent(studentId, filters = {}) {
    return this.#queryIssues({ ...filters, userId: studentId });
  }

  getAllIssues(filters = {}) {
    return this.#queryIssues(filters);
  }

  #queryIssues({ userId = null, category = '', status = '', priority = '', search = '' } = {}) {
    const conditions = [];
    const params = [];

    if (userId !== null && userId !== undefined) {
      conditions.push('i.user_id = ?');
      params.push(userId);
    }

    if (category && category !== 'All') {
      if (!VALID_ISSUE_CATEGORIES.includes(category)) {
        throw new AppError('Invalid category filter.', 400);
      }
      conditions.push('i.category = ?');
      params.push(category);
    }

    if (status && status !== 'All') {
      if (!ISSUE_STATUSES.includes(status)) {
        throw new AppError('Invalid status filter.', 400);
      }
      conditions.push('i.status = ?');
      params.push(status);
    }

    if (priority && priority !== 'All') {
      if (!ISSUE_PRIORITIES.includes(priority)) {
        throw new AppError('Invalid priority filter.', 400);
      }
      conditions.push('i.priority = ?');
      params.push(priority);
    }

    if (search && typeof search === 'string' && search.trim().length > 0) {
      const pattern = `%${search.trim()}%`;
      conditions.push(
        '(i.title LIKE ? OR i.building LIKE ? OR i.location LIKE ? OR i.description LIKE ? OR u.name LIKE ?)'
      );
      params.push(pattern, pattern, pattern, pattern, pattern);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const sql = `
      SELECT
        i.*,
        u.name AS student_name,
        u.email AS student_email
      FROM issues i
      INNER JOIN users u ON i.user_id = u.id
      ${whereClause}
      ORDER BY datetime(i.created_at) DESC, i.id DESC
    `;

    const rows = this.#db.prepare(sql).all(...params);
    return rows.map((row) => Issue.fromDatabaseRow(row));
  }

  getIssueById(issueId, currentUser) {
    const id = Number(issueId);
    if (!Number.isInteger(id) || id <= 0) {
      throw new AppError('Invalid issue ID.', 400);
    }

    const row = this.#db
      .prepare(
        `SELECT
           i.*,
           u.name AS student_name,
           u.email AS student_email
         FROM issues i
         INNER JOIN users u ON i.user_id = u.id
         WHERE i.id = ?`
      )
      .get(id);

    if (!row) {
      throw new AppError('Complaint not found.', 404);
    }

    const issue = Issue.fromDatabaseRow(row);

    // Students may only view their own complaints; Staff can view any complaint
    if (!currentUser.canManageAllIssues() && issue.userId !== currentUser.id) {
      throw new AppError('You do not have permission to view this complaint.', 403);
    }

    return issue;
  }

  updateIssueStatus(issueId, { status, priority, resolutionNotes }, currentUser) {
    if (!currentUser.canManageAllIssues()) {
      throw new AppError('Only authorized campus staff can update complaint status.', 403);
    }

    const { isValid, errors } = Issue.validateStatusUpdate({ status, priority, resolutionNotes });
    if (!isValid) {
      throw new AppError('Validation failed.', 400, errors);
    }

    // Verify issue exists
    const existing = this.getIssueById(issueId, currentUser);
    const nextPriority = priority ?? existing.priority ?? 'medium';

    const cleanNotes =
      resolutionNotes !== undefined && resolutionNotes !== null
        ? resolutionNotes.trim() || null
        : null;

    this.#db
      .prepare(
        `UPDATE issues
         SET status = ?,
             priority = ?,
             resolution_notes = ?,
             updated_at = datetime('now')
         WHERE id = ?`
      )
      .run(status, nextPriority, cleanNotes, Number(issueId));

    return this.getIssueById(issueId, currentUser);
  }

  deleteIssue(issueId, currentUser) {
    const issue = this.getIssueById(issueId, currentUser);

    // Polymorphic check: Staff can delete any issue; Student can only delete own 'Open' issue
    if (!currentUser.canDeleteIssue(issue)) {
      throw new AppError(
        'You can only withdraw your own complaints while their status is still Open.',
        403
      );
    }

    this.#db.prepare('DELETE FROM issues WHERE id = ?').run(issue.id);
    return { deletedId: issue.id, imageUrl: issue.imageUrl };
  }

  getStats(currentUser) {
    const isStaff = currentUser.canManageAllIssues();
    const whereClause = isStaff ? '' : 'WHERE user_id = ?';
    const params = isStaff ? [] : [currentUser.id];

    const row = this.#db
      .prepare(
        `SELECT
           COUNT(*) AS total,
           COALESCE(SUM(CASE WHEN status = 'Open' THEN 1 ELSE 0 END), 0) AS open,
           COALESCE(SUM(CASE WHEN status = 'In Progress' THEN 1 ELSE 0 END), 0) AS inProgress,
           COALESCE(SUM(CASE WHEN status = 'Resolved' THEN 1 ELSE 0 END), 0) AS resolved,
           COALESCE(SUM(CASE WHEN priority = 'high' AND status != 'Resolved' THEN 1 ELSE 0 END), 0) AS highPriority
         FROM issues
         ${whereClause}`
      )
      .get(...params);

    return {
      total: Number(row.total) || 0,
      open: Number(row.open) || 0,
      inProgress: Number(row.inProgress) || 0,
      resolved: Number(row.resolved) || 0,
      highPriority: Number(row.highPriority) || 0,
    };
  }
}
