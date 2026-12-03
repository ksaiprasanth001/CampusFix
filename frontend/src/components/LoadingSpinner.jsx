export default function LoadingSpinner({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-slate-200 border-t-blue-600" />
      <p className="mt-3 text-sm font-medium">{label}</p>
    </div>
  );
}
