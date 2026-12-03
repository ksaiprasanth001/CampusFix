import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, LockKeyhole, ShieldCheck } from 'lucide-react';
import AuthForm from '../components/AuthForm';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { getHomePathForRole } from '../utils/formatters';

export default function StaffLoginPage() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return (
    <main className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-[#071a38] p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_25%,rgba(37,99,235,.35),transparent_32%)]" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative my-auto max-w-lg">
          <ShieldCheck className="size-12 text-blue-400" />
          <h1 className="mt-6 text-5xl font-extrabold leading-tight tracking-tight">
            Campus operations, clearly organized.
          </h1>
          <p className="mt-5 text-lg leading-8 text-slate-300">
            Prioritize requests, update progress, and keep students informed from one secure
            workspace.
          </p>
        </div>
      </section>

      <section className="flex items-center justify-center p-5 sm:p-10">
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-10 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft className="size-4" /> Back home
          </Link>
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <div className="flex size-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <LockKeyhole className="size-5" />
          </div>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-[#071a38]">
            Staff &amp; Admin sign in
          </h2>
          <p className="mt-2 text-sm text-slate-500">Authorized campus personnel only.</p>
          <div className="mt-8">
            <AuthForm mode="login" portal="staff" />
          </div>
          <p className="mt-7 text-center text-xs leading-5 text-slate-400">
            Need a staff account? Contact your CampusFix administrator.
          </p>
          <div className="mt-6 border-t border-slate-200 pt-5 text-center">
            <Link
              to="/login"
              className="text-sm font-semibold text-slate-600 hover:text-blue-600"
            >
              Student? Sign in to student portal
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
