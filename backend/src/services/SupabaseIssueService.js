import { AppError } from '../utils/AppError.js';

export const SUPABASE_STATUSES = [
  'open',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
  'reopened',
];

export const SUPABASE_PRIORITIES = ['low', 'medium', 'high', 'emergency'];

const ISSUE_SELECT = `
  *,
  category:categories(id, name),
  reporter:profiles!issues_reported_by_fkey(id, full_name, email, student_id, department),
  assignee:profiles!issues_assigned_to_fkey(id, full_name, email, department)
`;

export class SupabaseIssueService {
  #adminClient;
  #createUserClient;
  #storageService;

  constructor(supabaseClients, storageService) {
    this.#adminClient = supabaseClients.adminClient;
    this.#createUserClient = supabaseClients.createUserClient;
    this.#storageService = storageService;
  }

  #clientFor(accessToken) {
    return accessToken ? this.#createUserClient(accessToken) : this.#adminClient;
  }

  async #formatIssue(row) {
    if (!row) return null;
    const signedImageUrl = row.image_url
      ? await this.#storageService.createSignedUrl('issue-images', row.image_url)
      : null;

    return {
      id: row.id,
      issueNumber: row.issue_number,
      userId: row.reported_by,
      reportedBy: row.reported_by,
      studentName: row.reporter?.full_name || null,
      studentEmail: row.reporter?.email || null,
      studentId: row.reporter?.student_id || null,
      assignedTo: row.assigned_to || null,
      assigneeName: row.assignee?.full_name || null,
      assigneeEmail: row.assignee?.email || null,
      assigneeDepartment: row.assignee?.department || null,
      title: row.title,
      categoryId: row.category_id,
      category: row.category?.name || 'Other',
      building: row.location_building || '',
      locationBuilding: row.location_building || '',
      locationFloor: row.location_floor || '',
      location: row.location_room || '',
      locationRoom: row.location_room || '',
      description: row.description,
      imageUrl: signedImageUrl,
      imagePath: row.image_url || null,
      status: row.status,
      priority: row.priority || 'medium',
      internalNotes: row.internal_notes || null,
      resolutionNotes: row.resolution_notes || null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      resolvedAt: row.resolved_at || null,
    };
  }

  async getCategories(accessToken) {
    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('categories')
      .select('id, name, description')
      .order('name', { ascending: true });

    if (error) {
      throw new AppError(`Failed to load categories: ${error.message}`, 500);
    }
    return data || [];
  }

  async #resolveCategoryId(categoryOrId) {
    if (!categoryOrId) {
      throw new AppError('Validation failed.', 400, { category: 'Please select a category.' });
    }
    const val = String(categoryOrId).trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

    const query = this.#adminClient.from('categories').select('id, name');
    const { data, error } = isUuid
      ? await query.eq('id', val).maybeSingle()
      : await query.ilike('name', val).maybeSingle();

    if (error || !data) {
      throw new AppError('Validation failed.', 400, { category: 'Invalid category selected.' });
    }
    return data.id;
  }

  async createIssue(
    currentUser,
    accessToken,
    { title, category, categoryId, building, locationBuilding, locationFloor, location, locationRoom, description, priority, imagePath }
  ) {
    const errors = {};
    const cleanTitle = String(title || '').trim();
    const cleanDesc = String(description || '').trim();
    const cleanBuilding = String(locationBuilding || building || '').trim();
    const cleanFloor = String(locationFloor || '').trim() || null;
    const cleanRoom = String(locationRoom || location || '').trim();
    const cleanPriority = priority ? String(priority).toLowerCase().trim() : 'medium';

    if (cleanTitle.length < 4 || cleanTitle.length > 120) {
      errors.title = 'Issue title must be between 4 and 120 characters.';
    }
    if (!cleanBuilding) {
      errors.building = 'Building name is required.';
    }
    if (!cleanRoom || cleanRoom.length < 1) {
      errors.location = 'Room or exact location is required.';
    }
    if (cleanDesc.length < 10 || cleanDesc.length > 2000) {
      errors.description = 'Description must be between 10 and 2,000 characters.';
    }
    if (!SUPABASE_PRIORITIES.includes(cleanPriority)) {
      errors.priority = 'Invalid priority.';
    }

    if (Object.keys(errors).length > 0) {
      throw new AppError('Validation failed.', 400, errors);
    }

    const resolvedCategoryId = await this.#resolveCategoryId(categoryId || category);
    const client = this.#clientFor(accessToken);

    const { data, error } = await client
      .from('issues')
      .insert({
        title: cleanTitle,
        description: cleanDesc,
        category_id: resolvedCategoryId,
        location_building: cleanBuilding,
        location_floor: cleanFloor,
        location_room: cleanRoom,
        priority: cleanPriority,
        status: 'open',
        reported_by: currentUser.id,
        image_url: imagePath || null,
      })
      .select(ISSUE_SELECT)
      .single();

    if (error || !data) {
      throw new AppError(`Failed to submit issue: ${error?.message || 'Unknown error'}`, 400);
    }

    // Record initial history entry (server-side audit log after RLS-enforced issue insert)
    const { error: historyError } = await this.#adminClient.from('issue_history').insert({
      issue_id: data.id,
      updated_by: currentUser.id,
      old_status: null,
      new_status: 'open',
      comment: 'Issue reported by student.',
    });
    if (historyError) {
      throw new AppError(`Failed to record issue history: ${historyError.message}`, 500);
    }

    return this.#formatIssue(data);
  }

  async attachIssueImage(issueId, imagePath) {
    const { data, error } = await this.#adminClient
      .from('issues')
      .update({ image_url: imagePath })
      .eq('id', issueId)
      .select(ISSUE_SELECT)
      .single();

    if (error) {
      throw new AppError(`Failed to attach issue image: ${error.message}`, 500);
    }
    return this.#formatIssue(data);
  }

  #applyFilters(issues, { search, category, status, priority }) {
    return issues.filter((issue) => {
      if (status && status !== 'All' && status !== 'all' && issue.status !== status) {
        return false;
      }
      if (category && category !== 'All' && category !== 'all' && issue.category !== category && issue.categoryId !== category) {
        return false;
      }
      if (priority && priority !== 'All' && priority !== 'all' && issue.priority !== priority) {
        return false;
      }
      if (search && String(search).trim()) {
        const q = String(search).trim().toLowerCase();
        const hay = `${issue.issueNumber} ${issue.title} ${issue.building} ${issue.locationFloor} ${issue.location} ${issue.description} ${issue.studentName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }

  async getIssuesForStudent(userId, accessToken, filters = {}) {
    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('issues')
      .select(ISSUE_SELECT)
      .eq('reported_by', userId)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(`Failed to load your issues: ${error.message}`, 500);
    }

    const formatted = await Promise.all((data || []).map((row) => this.#formatIssue(row)));
    return this.#applyFilters(formatted, filters);
  }

  async getAuthorizedIssues(currentUser, accessToken, filters = {}) {
    if (!currentUser.canManageAllIssues()) {
      throw new AppError('You do not have permission to view campus-wide issues.', 403);
    }

    // Use user-scoped client so Supabase RLS enforces staff vs admin visibility!
    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('issues')
      .select(ISSUE_SELECT)
      .order('created_at', { ascending: false });

    if (error) {
      throw new AppError(`Failed to load issues: ${error.message}`, 500);
    }

    const formatted = await Promise.all((data || []).map((row) => this.#formatIssue(row)));
    return this.#applyFilters(formatted, filters);
  }

  async getStats(currentUser, accessToken) {
    const list = currentUser.canManageAllIssues()
      ? await this.getAuthorizedIssues(currentUser, accessToken)
      : await this.getIssuesForStudent(currentUser.id, accessToken);

    return {
      total: list.length,
      open: list.filter((i) => ['open', 'under_review', 'reopened'].includes(i.status)).length,
      assigned: list.filter((i) => i.status === 'assigned').length,
      inProgress: list.filter((i) => i.status === 'in_progress').length,
      resolved: list.filter((i) => i.status === 'resolved').length,
      highPriority: list.filter((i) => ['high', 'emergency'].includes(i.priority) && i.status !== 'resolved').length,
    };
  }

  async getIssueById(issueId, currentUser, accessToken) {
    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('issues')
      .select(ISSUE_SELECT)
      .eq('id', issueId)
      .maybeSingle();

    if (error) {
      throw new AppError(`Failed to load issue: ${error.message}`, 400);
    }
    if (!data) {
      throw new AppError('Complaint not found or access denied.', 404);
    }

    const issue = await this.#formatIssue(data);

    // Fetch timeline history, assignments, and feedback via RLS-enforced client
    const [historyRes, assignRes, feedbackRes] = await Promise.all([
      client
        .from('issue_history')
        .select('*, actor:profiles!issue_history_updated_by_fkey(id, full_name, role)')
        .eq('issue_id', issueId)
        .order('created_at', { ascending: true }),
      client
        .from('assignments')
        .select('*, staff:profiles!assignments_assigned_to_fkey(id, full_name, email, department), assigner:profiles!assignments_assigned_by_fkey(id, full_name)')
        .eq('issue_id', issueId)
        .order('created_at', { ascending: false }),
      client
        .from('feedback')
        .select('*, student:profiles!feedback_student_id_fkey(id, full_name)')
        .eq('issue_id', issueId)
        .order('created_at', { ascending: false }),
    ]);

    const history = (historyRes.data || []).map((h) => ({
      id: h.id,
      oldStatus: h.old_status,
      newStatus: h.new_status,
      comment: h.comment,
      createdAt: h.created_at,
      updatedByName: h.actor?.full_name || 'System',
      updatedByRole: h.actor?.role || 'staff',
    }));

    const latestStaffNote = [...history]
      .reverse()
      .find((h) => h.updatedByRole !== 'student' && h.comment)?.comment;

    return {
      ...issue,
      resolutionNotes: issue.resolutionNotes || latestStaffNote || null,
      history,
      assignments: (assignRes.data || []).map((a) => ({
        id: a.id,
        assignedTo: a.assigned_to,
        assignedToName: a.staff?.full_name || a.staff?.email || 'Staff',
        assignedByName: a.assigner?.full_name || 'Admin',
        department: a.department,
        dueDate: a.due_date,
        notes: a.notes,
        createdAt: a.created_at,
      })),
      feedback: (feedbackRes.data || []).map((f) => ({
        id: f.id,
        rating: f.rating,
        comment: f.comment,
        studentName: f.student?.full_name || 'Student',
        createdAt: f.created_at,
      })),
    };
  }

  async assignIssue(issueId, { assignedTo, department = null, dueDate = null, notes = null }, currentUser, accessToken) {
    if (!currentUser.canAssignIssues()) {
      throw new AppError('Only administrators can assign issues to staff.', 403);
    }
    if (!assignedTo) {
      throw new AppError('Please select a staff member to assign.', 400);
    }

    // Verify target is staff or admin
    const { data: staffProfile, error: staffErr } = await this.#adminClient
      .from('profiles')
      .select('id, full_name, role, department')
      .eq('id', assignedTo)
      .maybeSingle();

    if (staffErr || !staffProfile || !['staff', 'admin'].includes(staffProfile.role)) {
      throw new AppError('Selected assignee must be a valid staff or admin user.', 400);
    }

    const client = this.#clientFor(accessToken);
    const { data: existing, error: findErr } = await client
      .from('issues')
      .select('id, issue_number, title, status, reported_by')
      .eq('id', issueId)
      .maybeSingle();

    if (findErr || !existing) {
      throw new AppError('Issue not found.', 404);
    }

    const nextStatus = existing.status === 'open' || existing.status === 'under_review' || existing.status === 'reopened'
      ? 'assigned'
      : existing.status;

    const { error: updateErr } = await client
      .from('issues')
      .update({
        assigned_to: assignedTo,
        status: nextStatus,
      })
      .eq('id', issueId);

    if (updateErr) {
      throw new AppError(`Failed to assign issue: ${updateErr.message}`, 400);
    }

    await client.from('assignments').insert({
      issue_id: issueId,
      assigned_to: assignedTo,
      assigned_by: currentUser.id,
      department: department || staffProfile.department || null,
      due_date: dueDate || null,
      notes: notes ? String(notes).trim() : null,
    });

    await client.from('issue_history').insert({
      issue_id: issueId,
      updated_by: currentUser.id,
      old_status: existing.status,
      new_status: nextStatus,
      comment: notes
        ? `Assigned to ${staffProfile.full_name}: ${String(notes).trim()}`
        : `Assigned to ${staffProfile.full_name}.`,
    });

    // Notify both assigned staff and reporting student
    await this.#adminClient.from('notifications').insert([
      {
        user_id: assignedTo,
        title: `New assignment: ${existing.issue_number}`,
        message: `You were assigned "${existing.title}".`,
        issue_id: issueId,
      },
      {
        user_id: existing.reported_by,
        title: `Report assigned: ${existing.issue_number}`,
        message: `Your issue "${existing.title}" has been assigned to ${staffProfile.full_name}.`,
        issue_id: issueId,
      },
    ]);

    return this.getIssueById(issueId, currentUser, accessToken);
  }

  async updateIssueStatus(
    issueId,
    { status, priority, internalNotes, resolutionNotes, comment },
    currentUser,
    accessToken
  ) {
    if (!currentUser.canManageAllIssues()) {
      throw new AppError('Only authorized staff or administrators can update issues.', 403);
    }

    if (!SUPABASE_STATUSES.includes(status)) {
      throw new AppError('Invalid status value.', 400);
    }
    if (priority && !SUPABASE_PRIORITIES.includes(priority)) {
      throw new AppError('Invalid priority value.', 400);
    }

    // Use user-scoped client so RLS verifies staff assignment!
    const client = this.#clientFor(accessToken);
    const { data: existing, error: findErr } = await client
      .from('issues')
      .select('id, issue_number, title, status, priority, assigned_to, reported_by')
      .eq('id', issueId)
      .maybeSingle();

    if (findErr || !existing) {
      throw new AppError('Issue not found or you are not authorized to modify it.', 404);
    }

    if (currentUser.role === 'staff' && existing.assigned_to !== currentUser.id) {
      throw new AppError('Staff members can only update issues assigned to them.', 403);
    }

    const updates = {
      status,
      priority: priority || existing.priority,
    };

    if (status === 'resolved') {
      updates.resolved_at = new Date().toISOString();
    } else if (status === 'reopened') {
      updates.resolved_at = null;
    }

    const { error: updateErr } = await client
      .from('issues')
      .update(updates)
      .eq('id', issueId);

    if (updateErr) {
      throw new AppError(`Failed to update issue: ${updateErr.message}`, 403);
    }

    const historyComment =
      (comment && String(comment).trim()) ||
      (resolutionNotes && String(resolutionNotes).trim()) ||
      (internalNotes && String(internalNotes).trim()) ||
      `Status changed from ${existing.status.replace('_', ' ')} to ${status.replace('_', ' ')}.`;

    const { error: historyErr } = await this.#adminClient.from('issue_history').insert({
      issue_id: issueId,
      updated_by: currentUser.id,
      old_status: existing.status,
      new_status: status,
      comment: historyComment,
    });
    if (historyErr) {
      throw new AppError(`Failed to record issue history: ${historyErr.message}`, 500);
    }

    // Notify student on status update
    await this.#adminClient.from('notifications').insert({
      user_id: existing.reported_by,
      title: `Issue ${existing.issue_number} updated`,
      message: `Status is now "${status.replace('_', ' ')}": ${historyComment}`,
      issue_id: issueId,
    });

    return this.getIssueById(issueId, currentUser, accessToken);
  }

  async reopenIssue(issueId, { comment }, currentUser, accessToken) {
    const client = this.#clientFor(accessToken);
    const { data: existing, error: findErr } = await client
      .from('issues')
      .select('id, issue_number, title, status, reported_by, assigned_to')
      .eq('id', issueId)
      .maybeSingle();

    if (findErr || !existing) {
      throw new AppError('Issue not found.', 404);
    }
    if (existing.reported_by !== currentUser.id) {
      throw new AppError('You can only reopen your own reports.', 403);
    }
    if (existing.status !== 'resolved') {
      throw new AppError('Only resolved issues can be reopened.', 400);
    }

    const { data: updatedRow, error: updateErr } = await client
      .from('issues')
      .update({ status: 'reopened', resolved_at: null })
      .eq('id', issueId)
      .select('id, status')
      .maybeSingle();

    if (updateErr) {
      throw new AppError(`Failed to reopen issue: ${updateErr.message}`, 400);
    }
    if (!updatedRow || updatedRow.status !== 'reopened') {
      throw new AppError('Reopening resolved issues is not permitted by database policy.', 403);
    }

    const reason = comment && String(comment).trim() ? String(comment).trim() : 'Issue reopened by student.';

    const { error: historyError } = await this.#adminClient.from('issue_history').insert({
      issue_id: issueId,
      updated_by: currentUser.id,
      old_status: 'resolved',
      new_status: 'reopened',
      comment: reason,
    });
    if (historyError) {
      throw new AppError(`Failed to record issue history: ${historyError.message}`, 500);
    }

    if (existing.assigned_to) {
      await this.#adminClient.from('notifications').insert({
        user_id: existing.assigned_to,
        title: `Issue reopened: ${existing.issue_number}`,
        message: `${currentUser.name} reopened "${existing.title}": ${reason}`,
        issue_id: issueId,
      });
    }

    return this.getIssueById(issueId, currentUser, accessToken);
  }

  async submitFeedback(issueId, { rating, comment }, currentUser, accessToken) {
    const numericRating = Number(rating);
    if (!Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
      throw new AppError('Rating must be between 1 and 5.', 400);
    }

    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('feedback')
      .insert({
        issue_id: issueId,
        student_id: currentUser.id,
        rating: numericRating,
        comment: comment ? String(comment).trim() : null,
      })
      .select('*')
      .single();

    if (error) {
      throw new AppError(
        error.code === '23505'
          ? 'You have already submitted feedback for this issue.'
          : `Unable to submit feedback: ${error.message}`,
        400
      );
    }
    return data;
  }

  async deleteIssue(issueId, currentUser, accessToken) {
    const client = this.#clientFor(accessToken);
    const { data: existing, error } = await client
      .from('issues')
      .select('id, reported_by, status')
      .eq('id', issueId)
      .maybeSingle();

    if (error || !existing) {
      throw new AppError('Issue not found.', 404);
    }
    if (!currentUser.canDeleteIssue({ reportedBy: existing.reported_by, status: existing.status })) {
      throw new AppError('You can only withdraw your own open issues.', 403);
    }

    const { error: delErr } = await this.#adminClient.from('issues').delete().eq('id', issueId);
    if (delErr) {
      throw new AppError(`Failed to delete issue: ${delErr.message}`, 400);
    }
    return { deletedId: issueId };
  }

  async getNotifications(userId, accessToken) {
    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(30);

    if (error) {
      throw new AppError(`Failed to load notifications: ${error.message}`, 500);
    }
    return (data || []).map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      issueId: n.issue_id,
      isRead: n.is_read,
      createdAt: n.created_at,
    }));
  }

  async markNotificationRead(notificationId, userId, accessToken) {
    const client = this.#clientFor(accessToken);
    const { error } = await client
      .from('notifications')
      .update({ is_read: true })
      .eq('id', notificationId)
      .eq('user_id', userId);

    if (error) {
      throw new AppError(`Failed to update notification: ${error.message}`, 400);
    }
    return { id: notificationId, isRead: true };
  }

  async getIssueImageUrl(issueId, accessToken) {
    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('issues')
      .select('id, image_url')
      .eq('id', issueId)
      .maybeSingle();

    if (error || !data) {
      throw new AppError('Complaint not found or access denied.', 404);
    }

    const imageUrl = data.image_url
      ? await this.#storageService.createSignedUrl('issue-images', data.image_url)
      : null;

    return { imageUrl };
  }

  async getAdminAnalytics(accessToken) {
    const client = this.#clientFor(accessToken);
    const [issuesRes, feedbackRes] = await Promise.all([
      client.from('issues').select('id, status, priority, category:categories(name)'),
      client.from('feedback').select('rating, comment, created_at, issue_id, student:profiles!feedback_student_id_fkey(full_name)'),
    ]);

    if (issuesRes.error) {
      throw new AppError(`Failed to load issue analytics: ${issuesRes.error.message}`, 500);
    }
    if (feedbackRes.error) {
      throw new AppError(`Failed to load feedback analytics: ${feedbackRes.error.message}`, 500);
    }

    const rows = issuesRes.data || [];
    const fb = feedbackRes.data || [];
    const avgRating =
      fb.length > 0
        ? Number((fb.reduce((sum, item) => sum + item.rating, 0) / fb.length).toFixed(2))
        : null;

    return {
      total: rows.length,
      byStatus: SUPABASE_STATUSES.reduce((acc, s) => {
        acc[s] = rows.filter((r) => r.status === s).length;
        return acc;
      }, {}),
      byPriority: SUPABASE_PRIORITIES.reduce((acc, p) => {
        acc[p] = rows.filter((r) => r.priority === p).length;
        return acc;
      }, {}),
      averageRating: avgRating,
      feedbackCount: fb.length,
      recentFeedback: fb.slice(0, 10),
    };
  }

  async createCategory({ name, description }, accessToken) {
    const cleanName = String(name || '').trim();
    if (cleanName.length < 2 || cleanName.length > 60) {
      throw new AppError('Category name must be between 2 and 60 characters.', 400);
    }
    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('categories')
      .insert({
        name: cleanName,
        description: description ? String(description).trim() : null,
      })
      .select('id, name, description, created_at')
      .single();

    if (error) {
      throw new AppError(`Failed to create category: ${error.message}`, 400);
    }
    return data;
  }

  async deleteCategory(categoryId, accessToken) {
    const client = this.#clientFor(accessToken);
    const { error } = await client.from('categories').delete().eq('id', categoryId);
    if (error) {
      throw new AppError(
        `Cannot delete category (it may be in use by existing issues): ${error.message}`,
        400
      );
    }
    return { deletedId: categoryId };
  }

  async sendNotification({ userId, title, message, issueId = null }, accessToken) {
    if (!userId || !String(title || '').trim() || !String(message || '').trim()) {
      throw new AppError('Recipient, title, and message are required.', 400);
    }
    const client = this.#clientFor(accessToken);
    const { data, error } = await client
      .from('notifications')
      .insert({
        user_id: userId,
        title: String(title).trim(),
        message: String(message).trim(),
        issue_id: issueId || null,
      })
      .select('*')
      .single();

    if (error) {
      throw new AppError(`Failed to send notification: ${error.message}`, 400);
    }
    return data;
  }
}