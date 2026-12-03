import { useEffect, useState } from 'react';
import { X, MapPin, Tag, Calendar, User, Trash2, MessageSquareText } from 'lucide-react';
import StatusBadge from './StatusBadge';
import StatusTracker from './StatusTracker';
import { ISSUE_STATUSES, formatDateTime } from '../utils/formatters';
import { resolveAssetUrl } from '../services/api';

export default function IssueDetailModal({
  issue,
  isStaff = false,
  onClose,
  onStatusUpdate,
  onDelete,
  updating = false,
  deleting = false,
}) {
  const [status, setStatus] = useState(issue?.status || 'Open');
  const [resolutionNotes, setResolutionNotes] = useState(issue?.resolutionNotes || '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (issue) {
      setStatus(issue.status);
      setResolutionNotes(issue.resolutionNotes || '');
      setConfirmDelete(false);
    }
  }, [issue]);

  if (!issue) return null;

  const imageUrl = resolveAssetUrl(issue.imageUrl);
  const canStudentDelete = !isStaff && issue.status === 'Open';
  const canDelete = isStaff || canStudentDelete;

  function handleSave(e) {
    e.preventDefault();
    onStatusUpdate?.(issue.id, { status, resolutionNotes });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
        onClick={onClose}
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">#{issue.id}</span>
              <StatusBadge status={issue.status} />
            </div>
            <h2 className="mt-1.5 text-lg font-bold text-slate-900">{issue.title}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          {/* Status tracker */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Resolution Progress
            </p>
            <StatusTracker status={issue.status} />
          </div>

          {/* Metadata grid */}
          <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5">
              <Tag className="h-4 w-4 shrink-0 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Category</p>
                <p className="font-medium text-slate-900">{issue.category}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5">
              <MapPin className="h-4 w-4 shrink-0 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Location</p>
                <p className="font-medium text-slate-900">{issue.location}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5">
              <Calendar className="h-4 w-4 shrink-0 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Submitted</p>
                <p className="font-medium text-slate-900">{formatDateTime(issue.createdAt)}</p>
              </div>
            </div>
            <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 px-3.5 py-2.5">
              <User className="h-4 w-4 shrink-0 text-blue-600" />
              <div>
                <p className="text-xs text-slate-500">Reported By</p>
                <p className="font-medium text-slate-900">
                  {issue.studentName || 'Student'}
                </p>
              </div>
            </div>
          </div>

          {/* Description */}
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Issue Description</h3>
            <p className="mt-2 whitespace-pre-line rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-700">
              {issue.description}
            </p>
          </div>

          {/* Uploaded image */}
          {imageUrl && (
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Attached Photo</h3>
              <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                <img
                  src={imageUrl}
                  alt={issue.title}
                  className="max-h-72 w-full object-contain"
                />
              </div>
            </div>
          )}

          {/* Resolution notes display for students */}
          {!isStaff && issue.resolutionNotes && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-blue-900">
                <MessageSquareText className="h-4 w-4 text-blue-600" />
                Staff Resolution Notes
              </div>
              <p className="mt-1.5 whitespace-pre-line text-sm text-blue-800">
                {issue.resolutionNotes}
              </p>
              <p className="mt-2 text-xs text-blue-600">
                Last updated: {formatDateTime(issue.updatedAt)}
              </p>
            </div>
          )}

          {/* Staff management form */}
          {isStaff && (
            <form
              onSubmit={handleSave}
              className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
            >
              <h3 className="text-sm font-semibold text-slate-900">
                Update Complaint Status
              </h3>

              <div>
                <label className="block text-xs font-medium text-slate-600">Status</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                >
                  {ISSUE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">
                  Resolution Notes (visible to the student)
                </label>
                <textarea
                  rows={3}
                  value={resolutionNotes}
                  onChange={(e) => setResolutionNotes(e.target.value)}
                  placeholder="Describe technician assignment, repair progress, or resolution details..."
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <span className="text-xs text-slate-500">
                  Last updated: {formatDateTime(issue.updatedAt)}
                </span>
                <button
                  type="submit"
                  disabled={updating}
                  className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
                >
                  {updating ? 'Saving...' : 'Save Status Update'}
                </button>
              </div>
            </form>
          )}

          {/* Delete action when appropriate */}
          {canDelete && (
            <div className="flex items-center justify-between border-t border-slate-200 pt-4">
              {confirmDelete ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl bg-rose-50 px-4 py-3">
                  <span className="text-sm font-medium text-rose-800">
                    Are you sure you want to delete this complaint?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => onDelete?.(issue.id)}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                    >
                      {deleting ? 'Deleting...' : 'Confirm Delete'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-600 hover:text-rose-700"
                >
                  <Trash2 className="h-4 w-4" />
                  {isStaff ? 'Delete Complaint' : 'Withdraw Open Complaint'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
