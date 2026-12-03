export const ISSUE_CATEGORIES = [
  'Electrical',
  'Plumbing',
  'Cleaning',
  'Furniture',
  'Classroom Equipment',
  'Internet',
  'Other',
];

export const ISSUE_STATUSES = [
  'open',
  'under_review',
  'assigned',
  'in_progress',
  'resolved',
  'reopened',
];

export const ISSUE_PRIORITIES = ['low', 'medium', 'high', 'emergency'];

export function normalizeStatusKey(status) {
  if (!status) return 'open';
  const lower = String(status).toLowerCase().trim().replace(/\s+/g, '_');
  if (lower === 'in-progress' || lower === 'in_progress') return 'in_progress';
  if (lower === 'under-review' || lower === 'under_review') return 'under_review';
  if (lower === 'assigned') return 'assigned';
  if (lower === 'resolved') return 'resolved';
  if (lower === 'reopened') return 'reopened';
  return 'open';
}

export function formatStatusLabel(status) {
  const key = normalizeStatusKey(status);
  const labels = {
    open: 'Open',
    under_review: 'Under Review',
    assigned: 'Assigned',
    in_progress: 'In Progress',
    resolved: 'Resolved',
    reopened: 'Reopened',
  };
  return labels[key] || 'Open';
}

export function parseBackendDate(value) {
  if (!value) return null;
  const normalized = value.includes('T') ? value : `${value.replace(' ', 'T')}Z`;
  const date = new Date(normalized);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function dateLabel(value) {
  const date = parseBackendDate(value);
  if (!date) return value || '—';
  return new Intl.DateTimeFormat('en', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(value) {
  const date = parseBackendDate(value);
  if (!date) return value || '—';
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function formatIssueLocation(issue) {
  if (!issue) return '—';
  const parts = [
    issue.building || issue.locationBuilding,
    issue.locationFloor,
    issue.location || issue.locationRoom,
  ].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : '—';
}

export function getHomePathForRole(role) {
  if (role === 'admin') return '/admin';
  if (role === 'staff') return '/staff';
  return '/dashboard';
}