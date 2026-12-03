import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import AuthForm from '../components/AuthForm';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { getHomePathForRole } from '../utils/formatters';

export default function LoginPage() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return (
    <main className="grid min-h-screen bg-slate-50 lg:grid-cols-2">
      <section className="relative hidden overflow-hidden bg-[#071a38] p-12 text-white lg:flex lg:flex-col">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(37,99,235,.35),transparent_35%),radial-gradient(circle_at_80%_80%,rgba(59,130,246,.2),transparent_28%)]" />
        <div className="relative">
          <Logo light />
        </div>
        <div className="relative my-auto max-w-lg">
          <p className="text-sm font-bold uppercase tracking-[.2em] text-blue-400">
            Student portal
          </p>
          <h1 className="mt-5 text-5xl font-extrabold leading-tight tracking-tight">
            Your campus. Your voice. Your impact.
          </h1>
          <div className="mt-8 space-y-4 text-sm text-slate-300">
            {[
              'Report issues in under two minutes',
              'Track progress with live status updates',
              'Keep every report organized in one place',
            ].map((item) => (
              <p key={item} className="flex items-center gap-3">
                <CheckCircle2 className="size-5 text-blue-400" />
                {item}
              </p>
            ))}
          </div>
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
          <p className="text-sm font-bold text-blue-600">Welcome back</p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-[#071a38]">
            Sign in to CampusFix
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            Track your reports and campus improvements.
          </p>
          <div className="mt-8">
            <AuthForm mode="login" portal="student" />
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">
            New to CampusFix?{' '}
            <Link to="/register" className="font-bold text-blue-600 hover:text-blue-700">
              Create an account
            </Link>
          </p>
          <div className="mt-8 border-t border-slate-200 pt-6 text-center">
            <Link
              to="/staff-login"
              className="text-sm font-semibold text-slate-600 hover:text-blue-600"
            >
              Are you staff? Open staff portal
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
