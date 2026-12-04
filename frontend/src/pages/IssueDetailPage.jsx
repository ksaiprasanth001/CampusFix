import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Check,
  Clock3,
  History,
  ImageOff,
  MapPin,
  RotateCcw,
  Star,
  Trash2,
  UserCheck,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { ImagePreviewModal } from '../components/ImagePreviewModal';
import { useAuth } from '../context/AuthContext';
import { issuesApi, resolveAssetUrl } from '../services/api';
import {
  dateLabel,
  formatDateTime,
  formatIssueLocation,
  formatStatusLabel,
  normalizeStatusKey,
} from '../utils/formatters';

const STATUS_TIMELINE = ['open', 'under_review', 'assigned', 'in_progress', 'resolved'];

export default function IssueDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [issue, setIssue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [rating, setRating] = useState(5);
  const [feedbackComment, setFeedbackComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [error, setError] = useState('');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [photoSrc, setPhotoSrc] = useState(null);
  const [photoRefreshed, setPhotoRefreshed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchIssue() {
      setLoading(true);
      setError('');
      try {
        const res = await issuesApi.getIssueById(id);
        if (!active) return;
        setIssue(res.data);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load this report.');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchIssue();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleWithdraw() {
    if (!issue) return;
    if (!window.confirm('Are you sure you want to withdraw this open report? This cannot be undone.')) {
      return;
    }
    setDeleting(true);
    setError('');
    try {
      await issuesApi.deleteIssue(issue.id);
      navigate(user?.role === 'staff' ? '/staff' : '/issues', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not withdraw this report.');
    } finally {
      setDeleting(false);
    }
  }

  async function handleReopen() {
    if (!issue) return;
    if (!window.confirm('Reopen this resolved issue so campus staff can review it again?')) {
      return;
    }
    setReopening(true);
    setError('');
    try {
      const res = await issuesApi.reopenIssue(issue.id, {
        comment: 'Reopened by student because issue persists.',
      });
      setIssue((prev) => ({ ...prev, ...res.data }));
    } catch (err) {
      setError(err.message || 'Could not reopen this report.');
    } finally {
      setReopening(false);
    }
  }

  async function handleFeedbackSubmit(e) {
    e.preventDefault();
    if (!issue) return;
    setSubmittingFeedback(true);
    setError('');
    setFeedbackSuccess('');
    try {
      const res = await issuesApi.submitFeedback(issue.id, {
        rating,
        comment: feedbackComment.trim() || null,
      });
      setIssue((prev) => ({
        ...prev,
        feedback: [res.data, ...(prev.feedback || [])],
      }));
      setFeedbackComment('');
      setFeedbackSuccess('Thank you! Your feedback has been recorded.');
    } catch (err) {
      setError(err.message || 'Unable to submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  }

  const backHref = user?.role === 'admin' ? '/admin' : user?.role === 'staff' ? '/staff' : '/issues';
  const normalizedStatus = normalizeStatusKey(issue?.status);
  const currentIndex =
    normalizedStatus === 'reopened' ? 1 : STATUS_TIMELINE.indexOf(normalizedStatus);
  const photoUrl = resolveAssetUrl(issue?.imageUrl);

  useEffect(() => {
    setPhotoSrc(photoUrl);
    setPhotoRefreshed(false);
    setPhotoFailed(false);
  }, [photoUrl]);

  async function handlePhotoError() {
    if (!photoRefreshed && issue?.id) {
      setPhotoRefreshed(true);
      try {
        const res = await issuesApi.refreshImageUrl(issue.id);
        const freshUrl = resolveAssetUrl(res?.data?.imageUrl);
        if (freshUrl) {
          setPhotoSrc(freshUrl);
          return;
        }
      } catch {
        // Fall through
      }
    }
    setPhotoFailed(true);
  }

  return (
    <DashboardLayout active={user?.role === 'staff' ? 'staff' : 'issues'}>
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
        <Link
          to={backHref}
          className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-blue-600"
        >
          <ArrowLeft className="size-4" />
          Back to reports
        </Link>

        {loading ? (
          <div className="mt-12">
            <LoadingSpinner label="Loading report details..." />
          </div>
        ) : error && !issue ? (
          <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            <AlertCircle className="size-5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : issue ? (
          <>
            {error && (
              <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                <AlertCircle className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={issue.status} />
                  <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold capitalize text-slate-600">
                    {issue.priority || 'medium'} priority
                  </span>
                </div>
                <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-[#071a38]">
                  {issue.title}
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  Report {issue.issueNumber || `#${String(issue.id).slice(0, 8)}`}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {user?.role === 'student' && normalizedStatus === 'open' && (
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleWithdraw}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-200 bg-white px-4 text-xs font-bold text-red-600 transition hover:bg-red-50 disabled:opacity-60"
                  >
                    <Trash2 className="size-3.5" />
                    {deleting ? 'Withdrawing...' : 'Withdraw report'}
                  </button>
                )}
                {user?.role === 'student' && normalizedStatus === 'resolved' && (
                  <button
                    type="button"
                    disabled={reopening}
                    onClick={handleReopen}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-amber-200 bg-white px-4 text-xs font-bold text-amber-700 transition hover:bg-amber-50 disabled:opacity-60"
                  >
                    <RotateCcw className="size-3.5" />
                    {reopening ? 'Reopening...' : 'Reopen issue'}
                  </button>
                )}
              </div>
            </div>

            <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_340px]">
              <div className="space-y-6">
                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <h2 className="font-bold text-[#071a38]">Issue details</h2>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Category
                      </p>
                      <p className="mt-2 text-sm font-semibold text-slate-900">{issue.category}</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                        Location
                      </p>
                      <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                        <MapPin className="size-4 shrink-0 text-blue-600" />
                        {formatIssueLocation(issue)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5">
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Description
                    </p>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-slate-600">
                      {issue.description}
                    </p>
                  </div>

                  {photoSrc && !photoFailed ? (
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="relative mt-6 block aspect-[16/9] w-full overflow-hidden rounded-2xl bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      title="Click to view full-size photo"
                    >
                      <img
                        src={photoSrc}
                        alt={issue.title}
                        onError={handlePhotoError}
                        className="size-full object-cover transition hover:scale-[1.01]"
                      />
                    </button>
                  ) : (
                    <div className="mt-6 flex items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-5 text-xs text-slate-400">
                      <ImageOff className="size-4 shrink-0" />
                      <span>No photo was uploaded for this report.</span>
                    </div>
                  )}
                </section>

                {issue.resolutionNotes && (
                  <section className="rounded-2xl border border-blue-100 bg-blue-50 p-6">
                    <p className="text-xs font-bold uppercase tracking-wider text-blue-600">
                      Latest staff note
                    </p>
                    <p className="mt-3 text-sm leading-6 text-slate-700">
                      {issue.resolutionNotes}
                    </p>
                  </section>
                )}

                {issue.assigneeName && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-2">
                      <UserCheck className="size-4 text-blue-600" />
                      <h2 className="font-bold text-[#071a38]">Assigned personnel</h2>
                    </div>
                    <p className="mt-2 text-sm font-semibold text-slate-800">{issue.assigneeName}</p>
                    {issue.assigneeDepartment && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        Department: {issue.assigneeDepartment}
                      </p>
                    )}
                  </section>
                )}

                {Array.isArray(issue.history) && issue.history.length > 0 && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="flex items-center gap-2">
                      <History className="size-4 text-blue-600" />
                      <h2 className="font-bold text-[#071a38]">Status history</h2>
                    </div>
                    <div className="mt-4 space-y-3">
                      {issue.history.map((entry) => (
                        <div
                          key={entry.id}
                          className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 text-sm"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-800">
                              {formatStatusLabel(entry.newStatus)}
                            </span>
                            <span className="text-xs text-slate-400">
                              {formatDateTime(entry.createdAt)}
                            </span>
                          </div>
                          {entry.comment && (
                            <p className="mt-1 text-xs text-slate-600">{entry.comment}</p>
                          )}
                          <p className="mt-1 text-[11px] text-slate-400">
                            Updated by {entry.updatedByName} ({entry.updatedByRole})
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {user?.role === 'student' && normalizedStatus === 'resolved' && (
                  <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="font-bold text-[#071a38]">Resolution feedback</h2>
                    {feedbackSuccess && (
                      <div className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                        {feedbackSuccess}
                      </div>
                    )}
                    {Array.isArray(issue.feedback) && issue.feedback.length > 0 ? (
                      <div className="mt-4 rounded-xl bg-slate-50 p-4">
                        <div className="flex items-center gap-1 text-amber-500">
                          {Array.from({ length: issue.feedback[0].rating }).map((_, idx) => (
                            <Star key={idx} className="size-4 fill-current" />
                          ))}
                        </div>
                        {issue.feedback[0].comment && (
                          <p className="mt-2 text-sm text-slate-700">{issue.feedback[0].comment}</p>
                        )}
                      </div>
                    ) : (
                      <form onSubmit={handleFeedbackSubmit} className="mt-4 space-y-4">
                        <div>
                          <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                            Rating
                          </span>
                          <div className="mt-2 flex gap-2">
                            {[1, 2, 3, 4, 5].map((value) => (
                              <button
                                key={value}
                                type="button"
                                onClick={() => setRating(value)}
                                className={`flex size-10 items-center justify-center rounded-xl border text-sm font-bold transition ${
                                  rating >= value
                                    ? 'border-amber-300 bg-amber-50 text-amber-600'
                                    : 'border-slate-200 bg-white text-slate-400'
                                }`}
                              >
                                <Star className={`size-4 ${rating >= value ? 'fill-current' : ''}`} />
                              </button>
                            ))}
                          </div>
                        </div>
                        <textarea
                          value={feedbackComment}
                          onChange={(e) => setFeedbackComment(e.target.value)}
                          placeholder="Share how well the issue was resolved (optional)..."
                          className="min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
                        />
                        <button
                          type="submit"
                          disabled={submittingFeedback}
                          className="inline-flex h-10 items-center rounded-xl bg-blue-600 px-5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                        >
                          {submittingFeedback ? 'Submitting...' : 'Submit feedback'}
                        </button>
                      </form>
                    )}
                  </section>
                )}
              </div>

              <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="font-bold text-[#071a38]">Resolution progress</h2>
                <div className="mt-6 space-y-0">
                  {STATUS_TIMELINE.map((statusKey, index) => {
                    const complete = index <= currentIndex;
                    return (
                      <div key={statusKey} className="relative flex gap-4 pb-8 last:pb-0">
                        {index < STATUS_TIMELINE.length - 1 && (
                          <span
                            className={`absolute top-8 left-[15px] h-[calc(100%-24px)] w-0.5 ${
                              index < currentIndex ? 'bg-blue-500' : 'bg-slate-200'
                            }`}
                          />
                        )}
                        <span
                          className={`relative z-10 grid size-8 shrink-0 place-items-center rounded-full border-2 ${
                            complete
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-200 bg-white text-slate-300'
                          }`}
                        >
                          {index < currentIndex || normalizedStatus === 'resolved' ? (
                            <Check className="size-4" />
                          ) : (
                            <span className="size-2 rounded-full bg-current" />
                          )}
                        </span>
                        <div>
                          <p
                            className={`text-sm font-bold ${
                              complete ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {formatStatusLabel(statusKey)}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">
                            {index === 0
                              ? `Reported ${dateLabel(issue.createdAt)}`
                              : index === currentIndex
                                ? `Updated ${dateLabel(issue.updatedAt)}`
                                : index < currentIndex
                                  ? 'Completed'
                                  : 'Pending'}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-7 space-y-3 border-t border-slate-100 pt-5 text-xs text-slate-500">
                  <p className="flex items-center gap-2">
                    <CalendarDays className="size-4 text-slate-400" />
                    Reported {dateLabel(issue.createdAt)}
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock3 className="size-4 text-slate-400" />
                    Latest update {dateLabel(issue.updatedAt)}
                  </p>
                </div>
              </aside>
            </div>
          </>
        ) : null}
      </div>
      <ImagePreviewModal
        src={previewOpen ? photoSrc : null}
        title={issue?.title}
        onClose={() => setPreviewOpen(false)}
      />
    </DashboardLayout>
  );
}
