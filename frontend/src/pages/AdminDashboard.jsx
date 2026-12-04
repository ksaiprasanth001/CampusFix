import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Clock3,
  FolderPlus,
  Send,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import { ImagePreviewModal, IssuePhotoThumbnail } from '../components/ImagePreviewModal';
import { adminApi, issuesApi } from '../services/api';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  dateLabel,
  formatIssueLocation,
  formatStatusLabel,
  normalizeStatusKey,
} from '../utils/formatters';

const INPUT_CLASS =
  'h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 outline-none focus:border-blue-500';

export default function AdminDashboard() {
  const [tab, setTab] = useState('issues');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [issues, setIssues] = useState([]);
  const [users, setUsers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [analytics, setAnalytics] = useState(null);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [previewImage, setPreviewImage] = useState(null);

  // New staff/admin form
  const [newUser, setNewUser] = useState({
    fullName: '',
    email: '',
    password: '',
    role: 'staff',
    department: '',
  });

  // New category form
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });

  // Notification form
  const [notif, setNotif] = useState({ userId: '', title: '', message: '' });

  async function loadAll() {
    setLoading(true);
    setError('');
    try {
      const [issuesRes, usersRes, metaRes, analyticsRes] = await Promise.all([
        issuesApi.getAllIssues(),
        adminApi.listUsers(),
        issuesApi.getMeta(),
        adminApi.getAnalytics(),
      ]);
      setIssues(issuesRes.data || []);
      setUsers(usersRes.data || []);
      setCategories(metaRes.data?.categoryItems || []);
      setAnalytics(analyticsRes.data || null);
    } catch (err) {
      setError(err.message || 'Failed to load admin console data.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const staffMembers = useMemo(
    () => users.filter((u) => u.role === 'staff'),
    [users]
  );

  function formatStaffOption(member) {
    const displayName = (member.fullName || member.name || '').trim();
    if (!displayName || displayName === member.email) {
      return member.email;
    }
    return `${displayName} — ${member.email}`;
  }

  const filteredIssues = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issues.filter((issue) => {
      const matchesQ =
        !q ||
        `${issue.title} ${issue.issueNumber || ''} ${issue.studentName || ''} ${issue.building || ''}`
          .toLowerCase()
          .includes(q);
      const matchesStatus =
        statusFilter === 'All' || normalizeStatusKey(issue.status) === statusFilter;
      return matchesQ && matchesStatus;
    });
  }, [issues, query, statusFilter]);

  async function handleAssign(issueId, assignedTo) {
    if (!assignedTo) return;
    setError('');
    setNotice('');
    try {
      const res = await issuesApi.assignIssue(issueId, { assignedTo });
      setIssues((prev) => prev.map((i) => (i.id === issueId ? res.data : i)));
      adminApi.getAnalytics().then((a) => setAnalytics(a.data || null)).catch(() => {});
      setNotice('Issue assigned successfully.');
    } catch (err) {
      setError(err.message || 'Failed to assign issue.');
    }
  }

  async function handleQuickUpdate(issueId, patch) {
    setError('');
    setNotice('');
    try {
      const res = await issuesApi.updateStatus(issueId, patch);
      setIssues((prev) => prev.map((i) => (i.id === issueId ? res.data : i)));
      adminApi.getAnalytics().then((a) => setAnalytics(a.data || null)).catch(() => {});
      setNotice('Issue updated.');
    } catch (err) {
      setError(err.message || 'Failed to update issue.');
    }
  }

  async function handleCreateUser(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await adminApi.createUser(newUser);
      setUsers((prev) => [res.data, ...prev]);
      setNewUser({ fullName: '', email: '', password: '', role: 'staff', department: '' });
      setNotice('Account created successfully.');
    } catch (err) {
      setError(err.message || 'Failed to create user.');
    }
  }

  async function handleCreateCategory(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const res = await adminApi.createCategory(newCategory);
      setCategories((prev) => [...prev, res.data]);
      setNewCategory({ name: '', description: '' });
      setNotice('Category added.');
    } catch (err) {
      setError(err.message || 'Failed to add category.');
    }
  }

  async function handleDeleteCategory(id) {
    if (!window.confirm('Delete this category? Categories in use by existing issues cannot be deleted.')) {
      return;
    }
    setError('');
    setNotice('');
    try {
      await adminApi.deleteCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      setNotice('Category deleted.');
    } catch (err) {
      setError(err.message || 'Failed to delete category.');
    }
  }

  async function handleSendNotification(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      await adminApi.sendNotification(notif);
      setNotif({ userId: '', title: '', message: '' });
      setNotice('Notification sent.');
    } catch (err) {
      setError(err.message || 'Failed to send notification.');
    }
  }

  const cards = [
    [ClipboardList, 'Total issues', analytics?.total ?? issues.length, 'bg-blue-50 text-blue-600'],
    [Clock3, 'Open / Reopened', (analytics?.byStatus?.open || 0) + (analytics?.byStatus?.reopened || 0), 'bg-amber-50 text-amber-600'],
    [UserCheck, 'Assigned', analytics?.byStatus?.assigned || 0, 'bg-indigo-50 text-indigo-600'],
    [Wrench, 'In progress', analytics?.byStatus?.in_progress || 0, 'bg-cyan-50 text-cyan-700'],
    [CheckCircle2, 'Resolved', analytics?.byStatus?.resolved || 0, 'bg-emerald-50 text-emerald-600'],
    [Star, 'Avg rating', analytics?.averageRating ? `${analytics.averageRating} / 5` : '—', 'bg-violet-50 text-violet-600'],
  ];

  return (
    <DashboardLayout active="admin">
      <div className="mx-auto max-w-[1500px] px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-blue-600">Administration</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#071a38]">
              CampusFix Admin Console
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Monitor campus issues, assign staff, manage categories, and review feedback.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              ['issues', 'Issues'],
              ['users', 'Users'],
              ['categories', 'Categories'],
              ['feedback', 'Feedback & Alerts'],
            ].map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`h-10 rounded-xl px-4 text-xs font-bold transition ${
                  tab === key
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </div>
        )}

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {cards.map(([Icon, label, value, style]) => (
            <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className={`grid size-10 place-items-center rounded-xl ${style}`}>
                <Icon className="size-4.5" />
              </span>
              <p className="mt-4 text-3xl font-extrabold text-[#071a38]">
                {loading ? '—' : value}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-500">{label}</p>
            </div>
          ))}
        </div>

        {loading ? (
          <div className="mt-12">
            <LoadingSpinner label="Loading admin console..." />
          </div>
        ) : tab === 'issues' ? (
          <section className="mt-7 rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-bold text-[#071a38]">All Campus Issues ({filteredIssues.length})</h2>
              <div className="flex flex-wrap gap-2">
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search title, #ID, student..."
                  className={`${INPUT_CLASS} w-56`}
                />
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className={INPUT_CLASS}
                >
                  <option value="All">All statuses</option>
                  {ISSUE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {formatStatusLabel(s)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="divide-y divide-slate-100">
              {filteredIssues.map((issue) => (
                <div key={issue.id} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <IssuePhotoThumbnail issue={issue} onOpenPreview={setPreviewImage} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          to={`/issues/${issue.id}`}
                          className="inline-flex items-center gap-1 font-bold text-slate-800 hover:text-blue-600"
                        >
                          {issue.issueNumber ? `${issue.issueNumber} · ` : ''}
                          {issue.title}
                          <ArrowUpRight className="size-3.5 text-slate-400" />
                        </Link>
                        <StatusBadge status={issue.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {issue.category} · {formatIssueLocation(issue)} · Reported by{' '}
                        {issue.studentName || issue.studentEmail || 'Student'} · {dateLabel(issue.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Assign staff"
                      value={issue.assignedTo || ''}
                      onChange={(e) => handleAssign(issue.id, e.target.value)}
                      className={INPUT_CLASS}
                    >
                      <option value="">
                        {staffMembers.length === 0 ? 'No staff accounts available' : 'Assign staff...'}
                      </option>
                      {staffMembers.map((m) => (
                        <option key={m.id} value={m.id}>
                          {formatStaffOption(m)}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Priority"
                      value={issue.priority || 'medium'}
                      onChange={(e) =>
                        handleQuickUpdate(issue.id, {
                          status: normalizeStatusKey(issue.status),
                          priority: e.target.value,
                        })
                      }
                      className={`${INPUT_CLASS} capitalize`}
                    >
                      {ISSUE_PRIORITIES.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Status"
                      value={normalizeStatusKey(issue.status)}
                      onChange={(e) =>
                        handleQuickUpdate(issue.id, {
                          status: e.target.value,
                          priority: issue.priority || 'medium',
                        })
                      }
                      className={INPUT_CLASS}
                    >
                      {ISSUE_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {formatStatusLabel(s)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : tab === 'users' ? (
          <div className="mt-7 grid gap-6 lg:grid-cols-[360px_1fr]">
            <form
              onSubmit={handleCreateUser}
              className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="size-4 text-blue-600" />
                <h2 className="font-bold text-[#071a38]">Provision Staff / Admin</h2>
              </div>
              <input
                required
                placeholder="Full name"
                value={newUser.fullName}
                onChange={(e) => setNewUser((p) => ({ ...p, fullName: e.target.value }))}
                className={`${INPUT_CLASS} w-full`}
              />
              <input
                required
                type="email"
                placeholder="College email"
                value={newUser.email}
                onChange={(e) => setNewUser((p) => ({ ...p, email: e.target.value }))}
                className={`${INPUT_CLASS} w-full`}
              />
              <input
                required
                type="password"
                placeholder="Temporary password (min 6 chars)"
                value={newUser.password}
                onChange={(e) => setNewUser((p) => ({ ...p, password: e.target.value }))}
                className={`${INPUT_CLASS} w-full`}
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={newUser.role}
                  onChange={(e) => setNewUser((p) => ({ ...p, role: e.target.value }))}
                  className={INPUT_CLASS}
                >
                  <option value="staff">Staff</option>
                  <option value="admin">Admin</option>
                </select>
                <input
                  placeholder="Department"
                  value={newUser.department}
                  onChange={(e) => setNewUser((p) => ({ ...p, department: e.target.value }))}
                  className={INPUT_CLASS}
                />
              </div>
              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
              >
                Create account
              </button>
            </form>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Users className="size-4 text-blue-600" />
                <h2 className="font-bold text-[#071a38]">All Users ({users.length})</h2>
              </div>
              <div className="mt-4 divide-y divide-slate-100">
                {users.map((u) => (
                  <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                    <div>
                      <p className="font-bold text-slate-800">{(u.fullName || u.name || '').trim() || u.email}</p>
                      <p className="text-xs text-slate-500">
                        {u.email} {u.department ? `· ${u.department}` : ''}
                      </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold uppercase text-slate-700">
                      {u.role}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : tab === 'categories' ? (
          <div className="mt-7 grid gap-6 lg:grid-cols-[360px_1fr]">
            <form
              onSubmit={handleCreateCategory}
              className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <FolderPlus className="size-4 text-blue-600" />
                <h2 className="font-bold text-[#071a38]">Add Category</h2>
              </div>
              <input
                required
                placeholder="Category name"
                value={newCategory.name}
                onChange={(e) => setNewCategory((p) => ({ ...p, name: e.target.value }))}
                className={`${INPUT_CLASS} w-full`}
              />
              <input
                placeholder="Description (optional)"
                value={newCategory.description}
                onChange={(e) => setNewCategory((p) => ({ ...p, description: e.target.value }))}
                className={`${INPUT_CLASS} w-full`}
              />
              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
              >
                Add category
              </button>
            </form>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-[#071a38]">Issue Categories ({categories.length})</h2>
              <div className="mt-4 divide-y divide-slate-100">
                {categories.map((cat) => (
                  <div key={cat.id} className="flex items-center justify-between py-3">
                    <div>
                      <p className="text-sm font-bold text-slate-800">{cat.name}</p>
                      {cat.description && (
                        <p className="text-xs text-slate-500">{cat.description}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : (
          <div className="mt-7 grid gap-6 lg:grid-cols-[380px_1fr]">
            <form
              onSubmit={handleSendNotification}
              className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center gap-2">
                <Bell className="size-4 text-blue-600" />
                <h2 className="font-bold text-[#071a38]">Send Notification</h2>
              </div>
              <select
                required
                value={notif.userId}
                onChange={(e) => setNotif((p) => ({ ...p, userId: e.target.value }))}
                className={`${INPUT_CLASS} w-full`}
              >
                <option value="">Select recipient...</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {formatStaffOption(u)} ({u.role})
                  </option>
                ))}
              </select>
              <input
                required
                placeholder="Title"
                value={notif.title}
                onChange={(e) => setNotif((p) => ({ ...p, title: e.target.value }))}
                className={`${INPUT_CLASS} w-full`}
              />
              <textarea
                required
                placeholder="Notification message..."
                value={notif.message}
                onChange={(e) => setNotif((p) => ({ ...p, message: e.target.value }))}
                className="min-h-24 w-full rounded-xl border border-slate-200 p-3 text-xs outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-xs font-bold text-white hover:bg-blue-700"
              >
                <Send className="size-3.5" /> Send notification
              </button>
            </form>

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-[#071a38]">
                Recent Student Feedback ({analytics?.feedbackCount || 0})
              </h2>
              <div className="mt-4 space-y-3">
                {(analytics?.recentFeedback || []).length === 0 ? (
                  <p className="text-xs text-slate-400">No feedback submitted yet.</p>
                ) : (
                  analytics.recentFeedback.map((fb, idx) => (
                    <div key={idx} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-800">
                          {fb.student?.full_name || 'Student'}
                        </span>
                        <span className="text-xs font-bold text-amber-600">{fb.rating} / 5 ★</span>
                      </div>
                      {fb.comment && <p className="mt-1 text-xs text-slate-600">{fb.comment}</p>}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
      <ImagePreviewModal
        src={previewImage?.src}
        title={previewImage?.title}
        onClose={() => setPreviewImage(null)}
      />
    </DashboardLayout>
  );
}
