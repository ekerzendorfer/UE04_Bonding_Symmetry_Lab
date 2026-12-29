import { ArrowUpRight } from 'lucide-react';
import { COURSE_LINKS } from '../chemistry/formatting';

export function LabHeader() {
  return (
    <header className="bg-[#0f172a] text-slate-50 border-b border-slate-800">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-white leading-snug">
            UE 04 · Bonding &amp; Symmetry Studio
          </h1>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-300 tracking-[0.01em]">
            Physical Chemistry II · Visual Laboratory &amp; Transfer Studio
          </p>
        </div>

        <nav
          aria-label="Course resources"
          className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm font-medium text-slate-200 shrink-0"
        >
          <a
            href={COURSE_LINKS.hub}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 py-1 text-slate-200 hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 rounded"
          >
            <span>← Course Hub</span>
          </a>
          <span aria-hidden="true" className="text-slate-600 select-none">
            ·
          </span>
          <a
            href={COURSE_LINKS.sheet}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 py-1 text-slate-200 hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 rounded"
          >
            <span>UE 04 Sheet</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </a>
          <span aria-hidden="true" className="text-slate-600 select-none">
            ·
          </span>
          <a
            href={COURSE_LINKS.theory}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 py-1 text-slate-200 hover:text-white underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400 rounded"
          >
            <span>Theory</span>
            <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
          </a>
        </nav>
      </div>
    </header>
  );
}
