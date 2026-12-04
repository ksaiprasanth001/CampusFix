/**
 * Base User class demonstrating OOP Encapsulation and Abstraction.
 * The password hash (legacy SQLite mode) is stored in a private field (#passwordHash)
 * so it can never leak accidentally into API responses or logs.
 */
export class User {
  #passwordHash;

  constructor({
    id,
    name,
    fullName = null,
    email,
    passwordHash = null,
    role,
    studentId = null,
    phone = null,
    department = null,
    avatarUrl = null,
    createdAt = null,
    updatedAt = null,
  }) {
    if (new.target === User) {
      throw new Error('User is an abstract base class. Instantiate Student, Staff, or Admin instead.');
    }
    this.id = id;
    this.name = fullName || name;
    this.fullName = fullName || name;
    this.email = email;
    this.#passwordHash = passwordHash;
    this.role = role;
    this.studentId = studentId;
    this.phone = phone;
    this.department = department;
    this.avatarUrl = avatarUrl;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  getPasswordHash() {
    return this.#passwordHash;
  }

  getPermissions() {
    return [];
  }

  canManageAllIssues() {
    return false;
  }

  canManageStaff() {
    return false;
  }

  canAssignIssues() {
    return false;
  }

  canDeleteIssue(_issue) {
    return false;
  }

  toSafeJSON() {
    return {
      id: this.id,
      name: this.name,
      fullName: this.fullName,
      email: this.email,
      role: this.role,
      studentId: this.studentId,
      phone: this.phone,
      department: this.department,
      avatarUrl: this.avatarUrl,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
      permissions: this.getPermissions(),
    };
  }
}

export class Student extends User {
  constructor(props) {
    super({ ...props, role: 'student' });
  }

  getPermissions() {
    return [
      'create_issue',
      'view_own_issues',
      'delete_own_open_issue',
      'reopen_own_resolved_issue',
      'submit_feedback',
    ];
  }

  canDeleteIssue(issue) {
    const ownerId = issue.reportedBy ?? issue.userId;
    const status = String(issue.status || '').toLowerCase();
    return ownerId === this.id && status === 'open';
  }
}

export class Staff extends User {
  constructor(props) {
    super({ ...props, role: 'staff' });
  }

  getPermissions() {
    return [
      'view_assigned_issues',
      'update_assigned_issue_status',
      'add_internal_notes',
      'add_resolution_notes',
    ];
  }

  canManageAllIssues() {
    return true;
  }

  canDeleteIssue(_issue) {
    return false;
  }
}

export class Admin extends User {
  constructor(props) {
    super({ ...props, role: 'admin' });
  }

  getPermissions() {
    return [
      'view_all_issues',
      'assign_issues',
      'update_issue_status',
      'add_internal_notes',
      'add_resolution_notes',
      'manage_staff_accounts',
      'manage_categories',
      'delete_any_issue',
    ];
  }

  canManageAllIssues() {
    return true;
  }

  canManageStaff() {
    return true;
  }

  canAssignIssues() {
    return true;
  }

  canDeleteIssue(_issue) {
    return true;
  }
}

export class UserFactory {
  static fromDatabaseRow(row) {
    if (!row) return null;

    const cleanName = (row.full_name || row.name || '').trim();
    const displayName = cleanName || (row.email ? row.email.split('@')[0] : 'CampusFix User');

    const props = {
      id: row.id,
      name: displayName,
      fullName: displayName,
      email: row.email,
      passwordHash: row.password ?? null,
      studentId: row.student_id ?? null,
      phone: row.phone ?? null,
      department: row.department ?? null,
      avatarUrl: row.avatar_url ?? null,
      createdAt: row.created_at ?? null,
      updatedAt: row.updated_at ?? null,
    };

    if (row.role === 'admin') {
      return new Admin(props);
    }
    if (row.role === 'staff') {
      return new Staff(props);
    }
    return new Student(props);
  }
}