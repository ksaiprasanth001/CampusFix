import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  Bell,
  CheckCircle2,
  ChevronRight,
  CircleDot,
  ClipboardCheck,
  Gauge,
  MapPin,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from 'lucide-react';
import Logo from '../components/Logo';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../context/AuthContext';

const STATS = [
  ['12,480+', 'Reports submitted'],
  ['9,830', 'Issues resolved'],
  ['1,264', 'Active issues'],
  ['2.4 days', 'Avg. resolution'],
];

const STEPS = [
  [
    MessageSquareText,
    'Report an Issue',
    'Share the location, details, and a photo in under two minutes.',
  ],
  [
    ClipboardCheck,
    'Staff Review',
    'The right campus team is notified and prioritizes your report.',
  ],
  [BarChart3, 'Track Progress', 'Follow every update from open to actively being repaired.'],
  [
    CheckCircle2,
    'Issue Resolved',
    'Get notified when the fix is complete and your campus improves.',
  ],
];

const FEATURES = [
  [
    Gauge,
    'Live status tracking',
    'See exactly where every issue stands with a visual resolution timeline.',
  ],
  [
    ShieldCheck,
    'Role-based workspace',
    'Purpose-built, secure experiences for students and campus staff.',
  ],
  [
    CircleDot,
    'Smart prioritization',
    'Help staff focus on urgent safety and high-impact campus issues first.',
  ],
];

const MOCK_ISSUES = [
  ['Wi-Fi unavailable in Library', 'Central Library', 'In Progress'],
  ['Projector not turning on', 'Science Block · 204', 'Open'],
  ['Water leak near staircase', 'Hostel C · Level 2', 'Resolved'],
];

export default function LandingPage() {
  const { user } = useAuth();
  const dashboardPath = user?.role === 'staff' ? '/staff' : '/dashboard';
  const reportPath = user?.role === 'staff' ? '/staff' : user ? '/report' : '/login';

  return (
    <main className="overflow-hidden bg-white text-slate-950">
      <nav className="relative z-20 mx-auto flex h-20 max-w-7xl items-center justify-between px-5 lg:px-8">
        <Logo />
        <div className="hidden items-center gap-8 text-sm font-semibold text-slate-600 md:flex">
          <a href="#how-it-works" className="transition hover:text-blue-600">
            How it works
          </a>
          <a href="#features" className="transition hover:text-blue-600">
            Features
          </a>
          <a href="#about" className="transition hover:text-blue-600">
            About
          </a>
        </div>
        <div className="flex items-center gap-2">
          {user ? (
            <Link
              to={dashboardPath}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700"
            >
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="hidden rounded-xl px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-100 sm:block"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700"
              >
                Get started
              </Link>
            </>
          )}
        </div>
      </nav>

      <section className="relative">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_20%,#dbeafe_0,transparent_32%),radial-gradient(circle_at_15%_80%,#eff6ff_0,transparent_28%)]" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pt-16 pb-24 lg:grid-cols-[.9fr_1.1fr] lg:px-8 lg:pt-24 lg:pb-32">
          <div>
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700">
              <Sparkles className="size-3.5" /> Smarter campus operations, together
            </div>
            <h1 className="max-w-2xl text-5xl font-extrabold leading-[1.04] tracking-[-.045em] text-[#071a38] sm:text-6xl lg:text-[70px]">
              Make Your Campus Better,{' '}
              <span className="text-blue-600">One Report at a Time.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 text-slate-600">
              Report campus problems in seconds, follow every update, and help staff resolve what
              matters faster.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link
                to={reportPath}
                className="group inline-flex h-13 items-center justify-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-bold text-white shadow-xl shadow-blue-600/20 transition hover:-translate-y-0.5 hover:bg-blue-700"
              >
                Report an Issue{' '}
                <ArrowRight className="size-4 transition group-hover:translate-x-0.5" />
              </Link>
              <Link
                to={user ? dashboardPath : '/login'}
                className="inline-flex h-13 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 text-sm font-bold text-slate-800 shadow-sm transition hover:border-blue-200 hover:bg-blue-50"
              >
                Explore Dashboard <ChevronRight className="size-4" />
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-4 text-xs font-semibold text-slate-500">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-4 text-emerald-500" /> Secure &amp; role-based
              </span>
              <span className="flex items-center gap-1.5">
                <Zap className="size-4 text-amber-500" /> Report in under 2 min
              </span>
            </div>
          </div>

          {/* Interactive-style dashboard preview */}
          <div className="relative mx-auto w-full max-w-2xl">
            <div className="absolute -inset-8 rounded-[3rem] bg-blue-500/10 blur-3xl" />
            <div className="relative overflow-hidden rounded-[28px] border border-slate-200/80 bg-white p-2 shadow-[0_35px_90px_-25px_rgba(7,26,56,.28)]">
              <div className="flex min-h-[480px] overflow-hidden rounded-[22px] bg-[#f5f7fb]">
                <div className="hidden w-36 bg-[#071a38] p-4 text-white sm:block">
                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span className="grid size-7 place-items-center rounded-lg bg-blue-600">
                      <Wrench className="size-3.5" />
                    </span>
                    CampusFix
                  </div>
                  <div className="mt-10 space-y-2">
                    {['Overview', 'Report Issue', 'My Reports'].map((item, index) => (
                      <div
                        key={item}
                        className={`rounded-lg px-2.5 py-2 text-[9px] font-semibold ${
                          index === 0 ? 'bg-blue-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        {item}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex-1 p-5 sm:p-7">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-semibold text-slate-400">MONDAY, 14 OCT</p>
                      <h3 className="mt-1 text-lg font-bold text-[#071a38]">Good morning, Alex</h3>
                    </div>
                    <div className="grid size-9 place-items-center rounded-xl border border-slate-200 bg-white">
                      <Bell className="size-4 text-slate-500" />
                    </div>
                  </div>
                  <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
                    {[
                      ['12', 'Total', 'text-blue-600'],
                      ['4', 'Open', 'text-amber-600'],
                      ['3', 'Progress', 'text-violet-600'],
                      ['5', 'Resolved', 'text-emerald-600'],
                    ].map(([num, label, color]) => (
                      <div
                        key={label}
                        className="rounded-xl border border-slate-100 bg-white p-3 shadow-sm"
                      >
                        <p className={`text-xl font-extrabold ${color}`}>{num}</p>
                        <p className="mt-1 text-[9px] font-semibold text-slate-500">{label}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-[#071a38]">Recent reports</h4>
                      <span className="text-[9px] font-bold text-blue-600">View all</span>
                    </div>
                    <div className="mt-3 space-y-2.5">
                      {MOCK_ISSUES.map(([title, place, status]) => (
                        <div
                          key={title}
                          className="flex items-center gap-3 rounded-xl border border-slate-100 p-3"
                        >
                          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-blue-50">
                            <MapPin className="size-3.5 text-blue-600" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[10px] font-bold text-slate-800">{title}</p>
                            <p className="mt-0.5 text-[8px] text-slate-400">{place}</p>
                          </div>
                          <StatusBadge status={status} />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-5 -left-4 hidden items-center gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-xl md:flex">
              <span className="grid size-10 place-items-center rounded-xl bg-emerald-50">
                <CheckCircle2 className="size-5 text-emerald-600" />
              </span>
              <div>
                <p className="text-xs font-bold text-slate-900">Issue resolved</p>
                <p className="text-[10px] text-slate-500">Just now · Science Block</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-slate-100 bg-[#071a38]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-white/10 px-5 py-9 lg:grid-cols-4 lg:px-8">
          {STATS.map(([value, label]) => (
            <div key={label} className="px-4 py-4 text-center">
              <p className="text-2xl font-extrabold text-white sm:text-3xl">{value}</p>
              <p className="mt-1 text-xs font-medium text-slate-400">{label}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-7xl px-5 py-24 lg:px-8 lg:py-32">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[.2em] text-blue-600">
            Simple by design
          </p>
          <h2 className="mt-4 text-4xl font-extrabold tracking-tight text-[#071a38]">
            From report to resolution
          </h2>
          <p className="mt-4 text-slate-600">
            A transparent workflow that keeps students informed and helps campus teams act faster.
          </p>
        </div>
        <div className="relative mt-16 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([Icon, title, copy], index) => (
            <div
              key={title}
              className="group relative rounded-2xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-blue-200 hover:shadow-xl hover:shadow-blue-950/5"
            >
              <span className="pointer-events-none absolute top-5 right-5 text-5xl font-black text-slate-100">
                0{index + 1}
              </span>
              <span className="relative grid size-12 place-items-center rounded-xl bg-blue-50 text-blue-600 transition group-hover:bg-blue-600 group-hover:text-white">
                <Icon className="size-5" />
              </span>
              <h3 className="mt-6 font-bold text-[#071a38]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-500">{copy}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="bg-slate-50 py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-blue-600">
                Built for real campuses
              </p>
              <h2 className="mt-4 text-4xl font-extrabold tracking-tight text-[#071a38]">
                Everything your campus needs to stay responsive.
              </h2>
            </div>
            <p className="max-w-2xl text-slate-600">
              Clear ownership, faster triage, and real-time visibility—without email chains,
              spreadsheets, or lost paperwork.
            </p>
          </div>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {FEATURES.map(([Icon, title, copy]) => (
              <div key={title} className="rounded-2xl border border-slate-200 bg-white p-7">
                <Icon className="size-6 text-blue-600" />
                <h3 className="mt-5 text-lg font-bold text-[#071a38]">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{copy}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer id="about" className="bg-[#06152e] text-white">
        <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-2 lg:grid-cols-4 lg:px-8">
          <div className="lg:col-span-2">
            <Logo light />
            <p className="mt-5 max-w-md text-sm leading-6 text-slate-400">
              A smarter, more transparent way for students and staff to build safer, better campus
              spaces together.
            </p>
          </div>
          <div>
            <h4 className="text-sm font-bold">Platform</h4>
            <div className="mt-4 space-y-3 text-sm text-slate-400">
              <Link to={reportPath} className="block hover:text-white">
                Report an issue
              </Link>
              <Link to="/login" className="block hover:text-white">
                Student login
              </Link>
              <Link to="/staff-login" className="block hover:text-white">
                Staff portal
              </Link>
            </div>
          </div>
          <div>
            <h4 className="text-sm font-bold">Company</h4>
            <div className="mt-4 space-y-3 text-sm text-slate-400">
              <a href="#about" className="block hover:text-white">
                About
              </a>
              <a href="mailto:support@campusfix.edu" className="block hover:text-white">
                Contact
              </a>
              <a href="#about" className="block hover:text-white">
                Privacy
              </a>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10 py-5 text-center text-xs text-slate-500">
          © 2026 CampusFix. Built for better campuses.
        </div>
      </footer>
    </main>
  );
}
