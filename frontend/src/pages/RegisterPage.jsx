import { Link, Navigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import AuthForm from '../components/AuthForm';
import Logo from '../components/Logo';
import { useAuth } from '../context/AuthContext';
import { getHomePathForRole } from '../utils/formatters';

export default function RegisterPage() {
  const { user } = useAuth();

  if (user) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,#dbeafe,transparent_30%),#f8fafc] px-5 py-10">
      <div className="mx-auto max-w-md">
        <div className="flex items-center justify-between">
          <Logo />
          <Link
            to="/"
            aria-label="Back home"
            className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 hover:text-blue-600"
          >
            <ArrowLeft className="size-4" />
          </Link>
        </div>

        <div className="mt-10 rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl shadow-slate-900/8 sm:p-8">
          <p className="text-sm font-bold text-blue-600">Join CampusFix</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-[#071a38]">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-slate-500">Start making your campus better today.</p>
          <div className="mt-7">
            <AuthForm mode="register" />
          </div>
          <p className="mt-6 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-blue-600 hover:text-blue-700">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
