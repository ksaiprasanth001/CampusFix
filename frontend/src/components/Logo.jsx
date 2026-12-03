import { Link } from 'react-router-dom';
import { Wrench } from 'lucide-react';

export default function Logo({ light = false }) {
  return (
    <Link
      to="/"
      className={`inline-flex items-center gap-2.5 font-bold tracking-tight ${
        light ? 'text-white' : 'text-slate-950'
      }`}
    >
      <span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white shadow-lg shadow-blue-600/20">
        <Wrench className="size-4.5" strokeWidth={2.5} />
      </span>
      <span className="text-xl">
        Campus<span className="text-blue-600">Fix</span>
      </span>
    </Link>
  );
}
