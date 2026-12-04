import { useEffect, useState } from 'react';
import { Expand, ImageOff, X } from 'lucide-react';
import { issuesApi, resolveAssetUrl } from '../services/api';

export function ImagePreviewModal({ src, title, onClose }) {
  useEffect(() => {
    if (!src) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [src, onClose]);

  if (!src) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Complaint photo preview'}
    >
      <div
        className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-3 py-2">
          <p className="truncate text-sm font-bold text-[#071a38]">
            {title || 'Uploaded complaint photo'}
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="size-5" />
          </button>
        </div>
        <img
          src={src}
          alt={title || 'Uploaded complaint photo'}
          className="max-h-[78vh] w-auto rounded-xl object-contain"
        />
      </div>
    </div>
  );
}

export function IssuePhotoThumbnail({ issue, onOpenPreview, className = 'size-16' }) {
  const [src, setSrc] = useState(() => resolveAssetUrl(issue?.imageUrl));
  const [refreshed, setRefreshed] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setSrc(resolveAssetUrl(issue?.imageUrl));
    setRefreshed(false);
    setFailed(false);
  }, [issue?.id, issue?.imageUrl]);

  async function handleImageError() {
    if (!refreshed && issue?.id) {
      setRefreshed(true);
      try {
        const res = await issuesApi.refreshImageUrl(issue.id);
        const freshUrl = resolveAssetUrl(res?.data?.imageUrl);
        if (freshUrl) {
          setSrc(freshUrl);
          return;
        }
      } catch {
        // Fall through to failed state
      }
    }
    setFailed(true);
  }

  if (!src || failed) {
    return (
      <div
        className={`flex ${className} shrink-0 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-400`}
        title="No photo uploaded"
      >
        <ImageOff className="size-4" />
        <span className="mt-0.5 text-[9px] font-semibold">No photo</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onOpenPreview?.({ src, title: issue?.title })}
      className={`group relative ${className} shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500`}
      title="Click to view full-size photo"
    >
      <img
        src={src}
        alt={issue?.title || 'Complaint photo'}
        onError={handleImageError}
        className="size-full object-cover transition group-hover:scale-105"
      />
      <span className="absolute inset-0 flex items-center justify-center bg-slate-950/0 text-white opacity-0 transition group-hover:bg-slate-950/35 group-hover:opacity-100">
        <Expand className="size-4" />
      </span>
    </button>
  );
}
