import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  Clock3,
  MapPin,
  Plus,
} from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import StatusBadge from '../components/StatusBadge';
import LoadingSpinner from '../components/LoadingSpinner';
import { useAuth } from '../context/AuthContext';
import { issuesApi } from '../services/api';
import { dateLabel, formatIssueLocation } from '../utils/formatters';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState({ total: 0, open: 0, inProgress: 0, resolved: 0 });
  const [recentIssues, setRecentIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [statsRes, issuesRes] = await Promise.all([
          issuesApi.getStats(),
          issuesApi.getMyIssues(),
        ]);
        if (!active) return;
        setStats(statsRes.data);
        setRecentIssues(issuesRes.data.slice(0, 5));
      } catch (err) {
        if (!active) return;
        setError(err.message || 'Failed to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    [ClipboardList, 'Total reports', stats.total, 'text-blue-600', 'bg-blue-50'],
    [CircleDot, 'Open issues', stats.open, 'text-amber-600', 'bg-amber-50'],
    [Clock3, 'In progress', stats.inProgress, 'text-violet-600', 'bg-violet-50'],
    [CheckCircle2, 'Resolved', stats.resolved, 'text-emerald-600', 'bg-emerald-50'],
  ];

  const todayFormatted = new Intl.DateTimeFormat('en', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  return (
    <DashboardLayout active="dashboard">
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-slate-500">{todayFormatted}</p>
            <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#071a38]">
              Welcome back, {user?.name?.split(' ')[0] || 'Student'}
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              Here’s what’s happening with your campus reports.
            </p>
          </div>
          <Link
            to="/report"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700"
          >
            <Plus className="size-4" />
            Report New Issue
          </Link>
        </div>

        {error && (
          <div className="mt-6 flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="mt-10">
            <LoadingSpinner label="Loading your dashboard..." />
          </div>
        ) : (
          <>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map(([Icon, label, value, color, bg]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <span className={`grid size-11 place-items-center rounded-xl ${bg} ${color}`}>
                      <Icon className="size-5" />
                    </span>
                    <span className="text-3xl font-extrabold text-[#071a38]">{value}</span>
                  </div>
                  <p className="mt-5 text-sm font-semibold text-slate-500">{label}</p>
                </div>
              ))}
            </div>

            <div className="mt-7 rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 p-5">
                <div>
                  <h2 className="font-bold text-[#071a38]">Recent reports</h2>
                  <p className="mt-1 text-xs text-slate-400">Your latest campus submissions</p>
                </div>
                <Link
                  to="/issues"
                  className="flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700"
                >
                  View all <ArrowRight className="size-3.5" />
                </Link>
              </div>

              <div className="divide-y divide-slate-100">
                {recentIssues.map((issue) => (
                  <Link
                    to={`/issues/${issue.id}`}
                    key={issue.id}
                    className="flex items-center gap-4 p-5 transition hover:bg-slate-50"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-600">
                      <MapPin className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-slate-800">{issue.title}</p>
                      <p className="mt-1 text-xs text-slate-400">
                        {issue.category} · {formatIssueLocation(issue)} ·{' '}
                        {dateLabel(issue.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={issue.status} />
                  </Link>
                ))}

                {recentIssues.length === 0 && (
                  <div className="p-12 text-center">
                    <ClipboardList className="mx-auto size-8 text-slate-300" />
                    <p className="mt-3 text-sm font-semibold text-slate-500">
                      No reports yet. Your first report will appear here.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
