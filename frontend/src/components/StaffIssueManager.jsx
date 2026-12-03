import { useEffect, useState } from 'react';
import { LoaderCircle, Save } from 'lucide-react';
import { issuesApi } from '../services/api';
import {
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  formatStatusLabel,
  normalizeStatusKey,
} from '../utils/formatters';

const FIELD_CLASS =
  'h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 outline-none focus:border-blue-500';

export default function StaffIssueManager({ issue, onUpdated }) {
  const [status, setStatus] = useState(normalizeStatusKey(issue.status));
  const [priority, setPriority] = useState(issue.priority || 'medium');
  const [staffNote, setStaffNote] = useState(issue.resolutionNotes || '');
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    setStatus(normalizeStatusKey(issue.status));
    setPriority(issue.priority || 'medium');
    setStaffNote(issue.resolutionNotes || '');
  }, [issue.id, issue.status, issue.priority, issue.resolutionNotes]);

  async function handleSubmit(event) {
    event.preventDefault();
    setPending(true);
    setFeedback(null);

    try {
      const res = await issuesApi.updateStatus(issue.id, {
        status,
        priority,
        resolutionNotes: staffNote,
      });
      setFeedback({ type: 'success', text: 'Issue updated successfully.' });
      if (onUpdated) onUpdated(res.data);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message || 'Unable to update this issue.' });
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-3 lg:grid-cols-[1fr_1fr_2fr_auto] lg:items-end"
    >
      <label>
        <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Status
        </span>
        <select
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className={`${FIELD_CLASS} w-full`}
        >
          {ISSUE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {formatStatusLabel(s)}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Priority
        </span>
        <select
          name="priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className={`${FIELD_CLASS} w-full capitalize`}
        >
          {ISSUE_PRIORITIES.map((p) => (
            <option key={p} value={p} className="capitalize">
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </option>
          ))}
        </select>
      </label>

      <label>
        <span className="mb-1.5 block text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Staff note
        </span>
        <input
          name="staffNote"
          value={staffNote}
          onChange={(e) => setStaffNote(e.target.value)}
          className={`${FIELD_CLASS} w-full font-normal`}
          placeholder="Add a progress note..."
        />
      </label>

      <button
        type="submit"
        disabled={pending}
        className="flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-xs font-bold text-white transition hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Save className="size-4" />}
        Save
      </button>

      {feedback && (
        <p
          className={`text-xs lg:col-span-4 ${
            feedback.type === 'error' ? 'text-red-600' : 'text-emerald-600'
          }`}
        >
          {feedback.text}
        </p>
      )}
    </form>
  );
}
