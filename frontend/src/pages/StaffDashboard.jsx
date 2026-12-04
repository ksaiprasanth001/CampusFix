import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Check,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  Clock3,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import StaffIssueManager from '../components/StaffIssueManager';
import LoadingSpinner from '../components/LoadingSpinner';
import { ImagePreviewModal, IssuePhotoThumbnail } from '../components/ImagePreviewModal';
import { issuesApi, notificationsApi } from '../services/api';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  dateLabel,
  formatIssueLocation,
  formatStatusLabel,
  normalizeStatusKey,
} from '../utils/formatters';

const SELECT_CLASS =
  'h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 outline-none focus:border-blue-500';

export default function StaffDashboard() {
  const [issues, setIssues] = useState([]);
  const [categories, setCategories] = useState(ISSUE_CATEGORIES);
  const [notifications, setNotifications] = useState([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [priority, setPriority] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [previewImage, setPreviewImage] = useState(null);

  async function loadAllIssues() {
    setLoading(true);
    setError('');
    try {
      const res = await issuesApi.getAllIssues();
      setIssues(res.data);
    } catch (err) {
      setError(err.message || 'Failed to load campus complaints.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAllIssues();
    issuesApi
      .getMeta()
      .then((res) => {
        if (Array.isArray(res?.data?.categories) && res.data.categories.length > 0) {
          setCategories(res.data.categories);
        }
      })
      .catch(() => {});
    notificationsApi
      .list()
      .then((res) => {
        if (Array.isArray(res?.data)) setNotifications(res.data);
      })
      .catch(() => {});
  }, []);

  async function handleMarkRead(id) {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  }

  function handleIssueUpdated(updatedIssue) {
    setIssues((prev) =>
      prev.map((item) => (item.id === updatedIssue.id ? updatedIssue : item))
    );
  }

  const count = (predicate) => issues.filter(predicate).length;
  const cards = [
    [ClipboardList, 'Total assigned', issues.length, 'bg-blue-50 text-blue-600'],
    [CircleDot, 'Open / Reopened', count((i) => ['open', 'reopened'].includes(normalizeStatusKey(i.status))), 'bg-amber-50 text-amber-600'],
    [
      AlertTriangle,
      'High / Emergency',
      count((i) => ['high', 'emergency'].includes(i.priority) && normalizeStatusKey(i.status) !== 'resolved'),
      'bg-red-50 text-red-600',
    ],
    [Clock3, 'In progress', count((i) => normalizeStatusKey(i.status) === 'in_progress'), 'bg-violet-50 text-violet-600'],
    [CheckCircle2, 'Resolved', count((i) => normalizeStatusKey(i.status) === 'resolved'), 'bg-emerald-50 text-emerald-600'],
  ];

  const filtered = useMemo(
    () =>
      issues.filter((issue) => {
        const q = query.trim().toLowerCase();
        const matchesQuery =
          !q ||
          `${issue.title} ${issue.building ?? ''} ${issue.location ?? ''} ${issue.studentName ?? ''}`
            .toLowerCase()
            .includes(q);
        return (
          matchesQuery &&
          (status === 'All' || normalizeStatusKey(issue.status) === normalizeStatusKey(status)) &&
          (category === 'All' || issue.category === category) &&
          (priority === 'All' || (issue.priority || 'medium') === priority)
        );
      }),
    [issues, query, status, category, priority]
  );

  return (
    <DashboardLayout active="staff">
      <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
        <div>
          <p className="text-sm font-semibold text-blue-600">Campus operations</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#071a38]">
            Issue management
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Review, prioritize, and resolve campus reports efficiently.
          </p>
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {cards.map(([Icon, label, value, style]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className={`grid size-10 place-items-center rounded-xl ${style}`}>
                <Icon className="size-4.5" />
              </span>
              <p className="mt-5 text-3xl font-extrabold text-[#071a38]">{value}</p>
              <p className="mt-1 text-xs font-semibold text-slate-500">{label}</p>
            </div>
          ))}
        </div>

        <section className="mt-7 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-bold text-[#071a38]">Assigned issues</h2>
              <p className="mt-1 text-xs text-slate-400">
                {filtered.length} of {issues.length} assigned issues
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <label className="relative">
                <Search className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title, location, student..."
                  className="h-10 w-full rounded-xl border border-slate-200 pr-3 pl-9 text-xs outline-none focus:border-blue-500 sm:w-56"
                />
              </label>
              <div className="flex gap-2 overflow-x-auto">
                <span className="hidden items-center px-1 text-slate-400 sm:flex">
                  <SlidersHorizontal className="size-3.5" />
                </span>
                <select
                  className={SELECT_CLASS}
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                >
                  <option value="All">All statuses</option>
                  {ISSUE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {formatStatusLabel(s)}
                    </option>
                  ))}
                </select>
                <select
                  className={SELECT_CLASS}
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  <option value="All">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  className={SELECT_CLASS}
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="All">All priorities</option>
                  {ISSUE_PRIORITIES.map((p) => (
                    <option key={p} value={p} className="capitalize">
                      {p.charAt(0).toUpperCase() + p.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="py-16">
              <LoadingSpinner label="Loading campus reports..." />
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((issue) => (
                <article key={issue.id} className="p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                    <IssuePhotoThumbnail
                      issue={issue}
                      onOpenPreview={setPreviewImage}
                      className="size-20"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/issues/${issue.id}`}
                          className="inline-flex items-center gap-1 font-bold text-slate-800 hover:text-blue-600"
                        >
                          {issue.title}
                          <ArrowUpRight className="size-3.5 text-slate-400" />
                        </Link>
                        <StatusBadge status={issue.status} />
                        {(issue.priority === 'high' || issue.priority === 'emergency') && (
                          <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold capitalize text-red-700">
                            {issue.priority} priority
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {issue.category} · {formatIssueLocation(issue)} · {dateLabel(issue.createdAt)}
                      </p>
                      {issue.description && (
                        <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">
                          {issue.description}
                        </p>
                      )}
                      {(issue.studentName || issue.studentEmail) && (
                        <p className="mt-1 text-xs text-slate-400">
                          Reported by {issue.studentName ?? issue.studentEmail}
                        </p>
                      )}
                    </div>
                  </div>
                  <StaffIssueManager issue={issue} onUpdated={handleIssueUpdated} />
                </article>
              ))}

              {filtered.length === 0 && (
                <div className="py-16 text-center text-sm text-slate-500">
                  {issues.length === 0
                    ? 'No issues are currently assigned to you.'
                    : 'No assigned issues match your current filters.'}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="mt-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-blue-600" />
              <h2 className="font-bold text-[#071a38]">Notifications</h2>
            </div>
            <span className="text-xs font-semibold text-slate-400">
              {notifications.filter((n) => !n.isRead).length} unread
            </span>
          </div>
          <div className="mt-4 space-y-2.5">
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-400">No notifications yet.</p>
            ) : (
              notifications.slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-xs sm:flex-row sm:items-center ${
                    n.isRead
                      ? 'border-slate-100 bg-slate-50 text-slate-500'
                      : 'border-blue-100 bg-blue-50 text-slate-800'
                  }`}
                >
                  <div>
                    <p className="font-bold">{n.title}</p>
                    <p className="mt-0.5">{n.message}</p>
                  </div>
                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(n.id)}
                      className="inline-flex shrink-0 items-center gap-1 font-bold text-blue-600 hover:underline"
                    >
                      <Check className="size-3" /> Mark read
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </section>
      </div>
      <ImagePreviewModal
        src={previewImage?.src}
        title={previewImage?.title}
        onClose={() => setPreviewImage(null)}
      />
    </DashboardLayout>
  );
}
