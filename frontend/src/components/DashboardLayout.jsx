import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  ShieldCheck,
  UserCircle2,
  Users,
} from 'lucide-react';
import Logo from './Logo';
import { useAuth } from '../context/AuthContext';
import { notificationsApi } from '../services/api';

export default function DashboardLayout({ active, children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let mounted = true;
    async function loadUnread() {
      try {
        const res = await notificationsApi.list();
        if (mounted && Array.isArray(res?.data)) {
          setUnreadCount(res.data.filter((n) => !n.isRead).length);
        }
      } catch {
        // Notifications route is optional in SQLite fallback mode
      }
    }
    if (user) loadUnread();
    return () => {
      mounted = false;
    };
  }, [user]);

  const role = user?.role || 'student';
  const links =
    role === 'admin'
      ? [
          { to: '/admin', label: 'Admin console', icon: Users, key: 'admin' },
          { to: '/profile', label: 'My profile', icon: UserCircle2, key: 'profile' },
        ]
      : role === 'staff'
        ? [
            { to: '/staff', label: 'Operations', icon: ShieldCheck, key: 'staff' },
            { to: '/profile', label: 'My profile', icon: UserCircle2, key: 'profile' },
          ]
        : [
            { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, key: 'dashboard' },
            { to: '/report', label: 'Report issue', icon: PlusCircle, key: 'report' },
            { to: '/issues', label: 'My reports', icon: ClipboardList, key: 'issues' },
            { to: '/profile', label: 'Profile', icon: UserCircle2, key: 'profile' },
          ];

  const workspaceLabel =
    role === 'admin'
      ? 'Admin workspace'
      : role === 'staff'
        ? 'Staff workspace'
        : 'Student workspace';

  async function handleLogout() {
    await logout();
    navigate('/', { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-950">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#071a38] px-5 py-7 text-white lg:flex">
        <Logo light />

        <div className="mt-10 flex items-center justify-between text-[11px] font-bold uppercase tracking-[.18em] text-slate-500">
          <span>{workspaceLabel}</span>
          {unreadCount > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-blue-600/20 px-2 py-0.5 text-[10px] text-blue-300">
              <Bell className="size-3" /> {unreadCount}
            </span>
          )}
        </div>

        <nav className="mt-3 space-y-1.5">
          {links.map(({ to, label, icon: Icon, key }) => {
            const isActive = active ? active === key : undefined;
            return (
              <NavLink
                key={to}
                to={to}
                className={({ isActive: routeActive }) => {
                  const selected = isActive ?? routeActive;
                  return `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                    selected
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-950/30'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`;
                }}
              >
                <Icon className="size-4.5" />
                {label}
              </NavLink>
            );
          })}
        </nav>

        <div className="mt-auto rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-3">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.name}
                className="size-10 shrink-0 rounded-xl object-cover"
              />
            ) : (
              <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-500 font-bold text-white">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{user?.name}</p>
              <p className="truncate text-xs text-slate-400">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="mt-4 flex w-full items-center gap-2 text-xs font-semibold text-slate-400 transition hover:text-white"
          >
            <LogOut className="size-3.5" />
            Sign out
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign out"
          className="rounded-xl border border-slate-200 p-2.5 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
        >
          <LogOut className="size-4" />
        </button>
      </header>

      <main className="pb-24 lg:ml-64 lg:pb-0">{children}</main>

      <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-around rounded-2xl border border-slate-200 bg-white/95 p-2 shadow-xl backdrop-blur lg:hidden">
        {links.map(({ to, label, icon: Icon, key }) => {
          const isActive = active ? active === key : undefined;
          return (
            <NavLink
              key={to}
              to={to}
              className={({ isActive: routeActive }) => {
                const selected = isActive ?? routeActive;
                return `flex min-w-16 flex-col items-center gap-1 rounded-xl px-2.5 py-2 text-[10px] font-bold ${
                  selected ? 'bg-blue-50 text-blue-700' : 'text-slate-500'
                }`;
              }}
            >
              <Icon className="size-4" />
              {label}
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}