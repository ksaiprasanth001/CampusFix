import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowUpRight,
  Inbox,
  MapPin,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { issuesApi } from '../services/api';
import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  dateLabel,
  formatIssueLocation,
} from '../utils/formatters';

const SELECT_CLASS =
  'h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-600 outline-none focus:border-blue-500';

export default function MyComplaintsPage() {
  const [issues, setIssues] = useState([]);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('All');
  const [category, setCategory] = useState('All');
  const [priority, setPriority] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function fetchMyReports() {
      setLoading(true);
      setError('');
      try {
        const res = await issuesApi.getMyIssues();
        if (!active) return;
        setIssues(res.data);
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Unable to load your reports.');
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchMyReports();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(
    () =>
      issues.filter((issue) => {
        const q = query.trim().toLowerCase();
        const matchesQuery =
          !q ||
          `${issue.title} ${issue.building ?? ''} ${issue.location ?? ''}`.toLowerCase().includes(q);
        return (
          matchesQuery &&
          (status === 'All' || issue.status === status) &&
          (category === 'All' || issue.category === category) &&
          (priority === 'All' || (issue.priority || 'medium') === priority)
        );
      }),
    [issues, query, status, category, priority]
  );

  return (
    <DashboardLayout active="issues">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#071a38]">My reports</h1>
            <p className="mt-2 text-sm text-slate-500">
              Search, filter, and track every issue you’ve submitted.
            </p>
          </div>
          <Link
            to="/report"
            className="hidden h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 sm:flex"
          >
            <Plus className="size-4" />
            New report
          </Link>
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="mt-7">
          <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
            <div className="flex flex-col gap-3 xl:flex-row">
              <label className="relative flex-1">
                <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by title, building, or room..."
                  className="h-11 w-full rounded-xl border border-slate-200 pr-4 pl-10 text-sm outline-none focus:border-blue-500"
                />
              </label>
              <div className="flex gap-2 overflow-x-auto">
                <span className="flex items-center px-2 text-slate-400">
                  <SlidersHorizontal className="size-4" />
                </span>
                <select
                  className={SELECT_CLASS}
                  value={status}
                  onChange={(event) => setStatus(event.target.value)}
                >
                  <option value="All">All statuses</option>
                  {ISSUE_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  className={SELECT_CLASS}
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                >
                  <option value="All">All categories</option>
                  {ISSUE_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <select
                  className={SELECT_CLASS}
                  value={priority}
                  onChange={(event) => setPriority(event.target.value)}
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
            <div className="mt-8">
              <LoadingSpinner label="Loading your reports..." />
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {filtered.map((issue) => (
                <Link
                  to={`/issues/${issue.id}`}
                  key={issue.id}
                  className="group flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg sm:flex-row sm:items-center"
                >
                  <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                    <MapPin className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-[#071a38]">{issue.title}</h3>
                      <StatusBadge status={issue.status} />
                    </div>
                    <p className="mt-1 text-sm text-slate-500">
                      {issue.category} · {formatIssueLocation(issue)}
                    </p>
                    <p className="mt-2 text-xs text-slate-400">
                      Reported {dateLabel(issue.createdAt)} ·{' '}
                      <span className="capitalize">{issue.priority || 'medium'} priority</span>
                    </p>
                  </div>
                  <ArrowUpRight className="size-4 shrink-0 text-slate-300 transition group-hover:text-blue-600" />
                </Link>
              ))}

              {filtered.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center">
                  <Inbox className="mx-auto size-8 text-slate-300" />
                  <h3 className="mt-4 font-bold text-slate-700">No reports found</h3>
                  <p className="mt-1 text-sm text-slate-500">
                    {issues.length > 0
                      ? 'Try changing your search or filters.'
                      : 'Submit your first campus report to track it here.'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
