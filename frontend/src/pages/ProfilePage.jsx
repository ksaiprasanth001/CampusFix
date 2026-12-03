import { useEffect, useState } from 'react';
import { Bell, Camera, Check, CheckCircle2, LoaderCircle } from 'lucide-react';
import DashboardLayout from '../components/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { notificationsApi, profileApi } from '../services/api';

const INPUT_CLASS =
  'mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-900 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.name || '');
  const [studentId, setStudentId] = useState(user?.studentId || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatarUrl || null);

  const [notifications, setNotifications] = useState([]);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setFullName(user?.name || '');
    setStudentId(user?.studentId || '');
    setPhone(user?.phone || '');
    setDepartment(user?.department || '');
    setAvatarPreview(user?.avatarUrl || null);
  }, [user]);

  useEffect(() => {
    let active = true;
    notificationsApi
      .list()
      .then((res) => {
        if (active && Array.isArray(res?.data)) setNotifications(res.data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  function handleAvatarChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile picture must be 2 MB or smaller.');
      return;
    }
    setError('');
    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMessage('');
    if (fullName.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }

    setPending(true);
    try {
      const formData = new FormData();
      formData.append('fullName', fullName.trim());
      if (user?.role === 'student') formData.append('studentId', studentId.trim());
      formData.append('phone', phone.trim());
      formData.append('department', department.trim());
      if (avatarFile) formData.append('avatar', avatarFile);

      await profileApi.update(formData);
      await refreshProfile();
      setAvatarFile(null);
      setMessage('Profile updated successfully.');
    } catch (err) {
      setError(err.message || 'Unable to update profile.');
    } finally {
      setPending(false);
    }
  }

  async function handleMarkRead(id) {
    try {
      await notificationsApi.markRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    } catch {
      // ignore
    }
  }

  return (
    <DashboardLayout active="profile">
      <div className="mx-auto max-w-4xl px-4 py-7 sm:px-7 lg:px-9 lg:py-9">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#071a38]">My Profile</h1>
        <p className="mt-2 text-sm text-slate-500">
          Manage your account details, profile picture, and recent notifications.
        </p>

        <div className="mt-7 grid gap-6 lg:grid-cols-[1fr_340px]">
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="flex items-center gap-4">
              {avatarPreview ? (
                <img
                  src={avatarPreview}
                  alt={fullName}
                  className="size-16 rounded-2xl object-cover ring-2 ring-slate-100"
                />
              ) : (
                <div className="grid size-16 place-items-center rounded-2xl bg-blue-600 text-xl font-bold text-white">
                  {fullName?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100">
                <Camera className="size-4" />
                Change photo
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </label>
            </div>

            {message && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{message}</span>
              </div>
            )}

            {error && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Full name
                </span>
                <input
                  className={INPUT_CLASS}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Email
                </span>
                <input className={`${INPUT_CLASS} bg-slate-50 text-slate-500`} value={user?.email || ''} disabled />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {user?.role === 'student' && (
                <label className="block">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Student ID
                  </span>
                  <input
                    className={INPUT_CLASS}
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. CS2026-042"
                  />
                </label>
              )}

              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Phone
                </span>
                <input
                  className={INPUT_CLASS}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Optional phone number"
                />
              </label>

              <label className="block">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Department
                </span>
                <input
                  className={INPUT_CLASS}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Computer Science"
                />
              </label>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-bold text-white shadow-lg shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60"
            >
              {pending && <LoaderCircle className="size-4 animate-spin" />}
              Save profile
            </button>
          </form>

          <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2">
              <Bell className="size-4 text-blue-600" />
              <h2 className="font-bold text-[#071a38]">Notifications</h2>
            </div>
            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-400">No notifications yet.</p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-3 text-xs ${
                      n.isRead ? 'border-slate-100 bg-slate-50 text-slate-500' : 'border-blue-100 bg-blue-50 text-slate-800'
                    }`}
                  >
                    <p className="font-bold">{n.title}</p>
                    <p className="mt-1">{n.message}</p>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="mt-2 inline-flex items-center gap-1 font-bold text-blue-600 hover:underline"
                      >
                        <Check className="size-3" /> Mark read
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </aside>
        </div>
      </div>
    </DashboardLayout>
  );
}
