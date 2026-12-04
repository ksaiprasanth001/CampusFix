import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../services/api';
import { getHomePathForRole } from '../utils/formatters';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FIELD_CLASS =
  'h-12 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-950 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10';

export default function AuthForm({ mode, portal = 'student' }) {
  const { login, register, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [studentId, setStudentId] = useState('');
  const [department, setDepartment] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [forgotMode, setForgotMode] = useState(false);
  const [pending, setPending] = useState(false);

  async function handleForgotSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    const cleanEmail = email.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(cleanEmail)) {
      setError('Enter a valid college email address.');
      return;
    }

    setPending(true);
    try {
      const res = await authApi.resetPassword({
        email: cleanEmail,
        redirectTo: `${window.location.origin}/reset-password`,
      });
      setInfoMessage(
        res.message || 'If an account exists for that email, a password reset link has been sent.'
      );
    } catch (err) {
      setError(err.message || 'Unable to send password reset email.');
    } finally {
      setPending(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    const nextFieldErrors = {};

    const cleanEmail = email.trim().toLowerCase();

    if (mode === 'register') {
      if (name.trim().length < 2) nextFieldErrors.name = 'Enter your full name.';
      if (studentId.trim().length < 2) {
        nextFieldErrors.studentId = 'Enter your Student ID (at least 2 characters).';
      } else if (studentId.trim().length > 40) {
        nextFieldErrors.studentId = 'Student ID cannot exceed 40 characters.';
      }
      if (department.trim().length < 2) {
        nextFieldErrors.department = 'Enter your department (at least 2 characters).';
      } else if (department.trim().length > 80) {
        nextFieldErrors.department = 'Department cannot exceed 80 characters.';
      }
      if (!EMAIL_PATTERN.test(cleanEmail)) nextFieldErrors.email = 'Enter a valid college email.';
      if (password.length < 6) nextFieldErrors.password = 'Use at least 6 characters.';
      if (password !== confirmPassword) nextFieldErrors.confirmPassword = 'Passwords do not match.';

      if (Object.keys(nextFieldErrors).length > 0) {
        setFieldErrors(nextFieldErrors);
        return;
      }

      setFieldErrors({});
      setPending(true);
      try {
        await register({
          name: name.trim(),
          fullName: name.trim(),
          email: cleanEmail,
          password,
          studentId: studentId.trim(),
          department: department.trim(),
        });
        navigate('/dashboard', { replace: true });
      } catch (err) {
        setError(err.message || 'An account with this email may already exist.');
        if (err.errors) setFieldErrors(err.errors);
      } finally {
        setPending(false);
      }
      return;
    }

    if (!EMAIL_PATTERN.test(cleanEmail) || !password) {
      setError('Enter a valid email and password.');
      return;
    }

    setFieldErrors({});
    setPending(true);
    try {
      const loggedInUser = await login({ email: cleanEmail, password });
      const isPersonnel = loggedInUser.role === 'staff' || loggedInUser.role === 'admin';
      if ((portal === 'staff' && !isPersonnel) || (portal !== 'staff' && isPersonnel)) {
        await logout();
        setError(`This account belongs in the ${loggedInUser.role} portal.`);
        return;
      }
      navigate(getHomePathForRole(loggedInUser.role), { replace: true });
    } catch (err) {
      const msg = err.message || '';
      setError(
        /invalid login credentials/i.test(msg)
          ? 'Incorrect email or password. Please check your credentials.'
          : msg || 'Email or password is incorrect.'
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {mode === 'register' && (
        <>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Full name</span>
            <input
              className={FIELD_CLASS}
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Alex Johnson"
            />
            {fieldErrors.name && (
              <span className="mt-1 block text-xs text-red-600">{fieldErrors.name}</span>
            )}
          </label>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Student ID</span>
              <input
                className={FIELD_CLASS}
                name="studentId"
                required
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                placeholder="e.g. CS2026-042"
              />
              {fieldErrors.studentId && (
                <span className="mt-1 block text-xs text-red-600">{fieldErrors.studentId}</span>
              )}
            </label>

            <label className="block">
              <span className="mb-2 block text-sm font-semibold text-slate-700">Department</span>
              <input
                className={FIELD_CLASS}
                name="department"
                required
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. Computer Science"
              />
              {fieldErrors.department && (
                <span className="mt-1 block text-xs text-red-600">{fieldErrors.department}</span>
              )}
            </label>
          </div>
        </>
      )}

      <label className="block">
        <span className="mb-2 block text-sm font-semibold text-slate-700">
          {portal === 'staff' ? 'Staff or Admin Email' : 'College email'}
        </span>
        <input
          className={FIELD_CLASS}
          name="email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder={
            portal === 'staff' ? 'Enter your staff or admin email' : 'you@college.edu'
          }
        />
        {fieldErrors.email && (
          <span className="mt-1 block text-xs text-red-600">{fieldErrors.email}</span>
        )}
      </label>

      {!forgotMode && (
        <label className="block">
          <span className="mb-2 block text-sm font-semibold text-slate-700">Password</span>
          <span className="relative block">
            <input
              className={`${FIELD_CLASS} pr-12`}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'login' ? 'Enter your password' : 'At least 6 characters'}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              onClick={() => setShowPassword((value) => !value)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </span>
          {fieldErrors.password && (
            <span className="mt-1 block text-xs text-red-600">{fieldErrors.password}</span>
          )}
        </label>
      )}

      {mode === 'register' && (
        <>
          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">
              Confirm password
            </span>
            <input
              className={FIELD_CLASS}
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repeat your password"
            />
            {fieldErrors.confirmPassword && (
              <span className="mt-1 block text-xs text-red-600">
                {fieldErrors.confirmPassword}
              </span>
            )}
          </label>

          <label className="block">
            <span className="mb-2 block text-sm font-semibold text-slate-700">Role</span>
            <select className={FIELD_CLASS} disabled defaultValue="student">
              <option value="student">Student</option>
            </select>
            <span className="mt-1.5 block text-xs text-slate-500">
              Staff accounts are provisioned by your college administrator.
            </span>
          </label>
        </>
      )}

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {forgotMode && mode === 'login' ? (
        <div className="space-y-4">
          {infoMessage && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {infoMessage}
            </div>
          )}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => {
                setForgotMode(false);
                setError('');
                setInfoMessage('');
              }}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Back to sign in
            </button>
          </div>
          <button
            type="button"
            disabled={pending}
            onClick={handleForgotSubmit}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
          >
            {pending && <LoaderCircle className="size-4 animate-spin" />}
            Send reset link
          </button>
        </div>
      ) : (
        <>
          {mode === 'login' && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setForgotMode(true);
                  setError('');
                  setInfoMessage('');
                }}
                className="text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                Forgot password?
              </button>
            </div>
          )}
          <button
            type="submit"
            disabled={pending}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 disabled:opacity-60"
          >
            {pending && <LoaderCircle className="size-4 animate-spin" />}
            {mode === 'login'
              ? portal === 'staff'
                ? 'Sign in to personnel portal'
                : 'Sign in as student'
              : 'Create student account'}
          </button>
        </>
      )}
    </form>
  );
}
