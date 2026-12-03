export const ISSUE_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Classroom Equipment',
  'Cleanliness',
  'Furniture',
  'Internet / Wi-Fi',
  'Safety',
  'Other',
];

export const LEGACY_ISSUE_CATEGORIES = [
  'Fans & Lights',
  'Desks & Chairs',
  'Water Leakage',
  'Projectors & AV',
  'Wi-Fi & Internet',
];

export const VALID_ISSUE_CATEGORIES = [...ISSUE_CATEGORIES, ...LEGACY_ISSUE_CATEGORIES];

export const ISSUE_STATUSES = ['Open', 'In Progress', 'Resolved'];
export const ISSUE_PRIORITIES = ['low', 'medium', 'high'];

/**
 * Issue domain model (OOP Class & Encapsulation).
 * Centralizes validation rules and clean JSON serialization for complaints.
 */
export class Issue {
  constructor({
    id,
    userId,
    studentName = null,
    studentEmail = null,
    title,
    category,
    building = '',
    location,
    description,
    imageUrl = null,
    status = 'Open',
    priority = 'medium',
    resolutionNotes = null,
    createdAt,
    updatedAt,
  }) {
    this.id = id;
    this.userId = userId;
    this.studentName = studentName;
    this.studentEmail = studentEmail;
    this.title = title;
    this.category = category;
    this.building = building;
    this.location = location;
    this.description = description;
    this.imageUrl = imageUrl;
    this.status = status;
    this.priority = priority;
    this.resolutionNotes = resolutionNotes;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  static validateCreateInput({ title, category, building, location, description, priority }) {
    const errors = {};

    if (!title || typeof title !== 'string' || title.trim().length < 4) {
      errors.title = 'Issue title must be at least 4 characters long.';
    } else if (title.trim().length > 120) {
      errors.title = 'Issue title cannot exceed 120 characters.';
    }

    if (!category || !VALID_ISSUE_CATEGORIES.includes(category)) {
      errors.category = `Category must be one of: ${ISSUE_CATEGORIES.join(', ')}.`;
    }

    if (building !== undefined && building !== null && typeof building === 'string' && building.trim().length > 120) {
      errors.building = 'Building name cannot exceed 120 characters.';
    }

    if (!location || typeof location !== 'string' || location.trim().length < 2) {
      errors.location = 'Please provide a valid building, floor, or room location.';
    } else if (location.trim().length > 120) {
      errors.location = 'Location cannot exceed 120 characters.';
    }

    if (!description || typeof description !== 'string' || description.trim().length < 10) {
      errors.description = 'Description must be at least 10 characters long.';
    } else if (description.trim().length > 2000) {
      errors.description = 'Description cannot exceed 2000 characters.';
    }

    if (priority !== undefined && priority !== null && !ISSUE_PRIORITIES.includes(priority)) {
      errors.priority = `Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}.`;
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  }

  static validateStatusUpdate({ status, priority, resolutionNotes }) {
    const errors = {};

    if (!status || !ISSUE_STATUSES.includes(status)) {
      errors.status = `Status must be one of: ${ISSUE_STATUSES.join(', ')}.`;
    }

    if (priority !== undefined && priority !== null && !ISSUE_PRIORITIES.includes(priority)) {
      errors.priority = `Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}.`;
    }

    if (resolutionNotes !== undefined && resolutionNotes !== null) {
      if (typeof resolutionNotes !== 'string') {
        errors.resolutionNotes = 'Resolution notes must be text.';
      } else if (resolutionNotes.trim().length > 1000) {
        errors.resolutionNotes = 'Resolution notes cannot exceed 1000 characters.';
      }
    }

    return {
      isValid: Object.keys(errors).length === 0,
      errors,
    };
  }

  static fromDatabaseRow(row) {
    if (!row) return null;

    return new Issue({
      id: row.id,
      userId: row.user_id,
      studentName: row.student_name ?? null,
      studentEmail: row.student_email ?? null,
      title: row.title,
      category: row.category,
      building: row.building ?? '',
      location: row.location,
      description: row.description,
      imageUrl: row.image_url ?? null,
      status: row.status,
      priority: row.priority ?? 'medium',
      resolutionNotes: row.resolution_notes ?? null,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    });
  }

  toJSON() {
    return {
      id: this.id,
      userId: this.userId,
      studentName: this.studentName,
      studentEmail: this.studentEmail,
      title: this.title,
      category: this.category,
      building: this.building,
      location: this.location,
      description: this.description,
      imageUrl: this.imageUrl,
      status: this.status,
      priority: this.priority,
      resolutionNotes: this.resolutionNotes,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
