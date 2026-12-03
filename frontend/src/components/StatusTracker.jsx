import { Check } from 'lucide-react';

const STEPS = [
  { key: 'Open', label: 'Submitted', subtitle: 'Awaiting staff review' },
  { key: 'In Progress', label: 'In Progress', subtitle: 'Maintenance underway' },
  { key: 'Resolved', label: 'Resolved', subtitle: 'Issue fixed & closed' },
];

export default function StatusTracker({ status }) {
  const currentIndex = Math.max(
    0,
    STEPS.findIndex((step) => step.key === status)
  );

  return (
    <div className="w-full py-2">
      <div className="flex items-start justify-between gap-2">
        {STEPS.map((step, index) => {
          const isCompleted = index < currentIndex || (status === 'Resolved' && index === 2);
          const isCurrent = index === currentIndex && status !== 'Resolved';

          return (
            <div key={step.key} className="relative flex flex-1 flex-col items-center text-center">
              {index < STEPS.length - 1 && (
                <div
                  className={`absolute top-4 left-1/2 h-0.5 w-full ${
                    index < currentIndex ? 'bg-blue-600' : 'bg-slate-200'
                  }`}
                />
              )}

              <div
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                  isCompleted
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : isCurrent
                      ? 'border-blue-600 bg-white text-blue-600 ring-4 ring-blue-50'
                      : 'border-slate-300 bg-white text-slate-400'
                }`}
              >
                {isCompleted ? <Check className="h-4 w-4" /> : index + 1}
              </div>

              <p
                className={`mt-2 text-xs font-semibold ${
                  isCompleted || isCurrent ? 'text-slate-900' : 'text-slate-400'
                }`}
              >
                {step.label}
              </p>
              <p className="mt-0.5 hidden text-[11px] text-slate-500 sm:block">{step.subtitle}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
