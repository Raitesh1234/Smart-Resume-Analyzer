import { FileCheck, Star, Briefcase, Zap } from "lucide-react";

interface MetricStripProps {
  resumesCount: number;
  averageScore: number | null;
  tipsCount: number;
  analysisSpeed?: string;
}

export function MetricStrip({
  resumesCount,
  averageScore,
  tipsCount,
  analysisSpeed = "5s",
}: MetricStripProps) {
  // If user has real data, format smoothly, or fallback to the reference demo numbers
  const displayResumes = resumesCount > 0 ? `${resumesCount}` : "245+";
  const displayScore =
    averageScore !== null ? `${averageScore}%` : "92%";
  const displayTips = tipsCount > 0 ? `${tipsCount}+` : "120+";

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Metric 1: Resumes Analyzed */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition hover:shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <FileCheck className="h-5 w-5" />
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            &uarr; 12%
          </span>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold tracking-tight text-slate-900">
            {displayResumes}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Resumes Analyzed</p>
        </div>
      </div>

      {/* Metric 2: Avg. Score */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition hover:shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
            <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            &uarr; 8%
          </span>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold tracking-tight text-slate-900">
            {displayScore}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Avg. Score</p>
        </div>
      </div>

      {/* Metric 3: Career Tips Given */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition hover:shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Briefcase className="h-5 w-5" />
          </div>
          <span className="inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
            &uarr; 15%
          </span>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold tracking-tight text-slate-900">
            {displayTips}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Career Tips Given</p>
        </div>
      </div>

      {/* Metric 4: Avg. Analysis Time */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs transition hover:shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-500">
            <Zap className="h-5 w-5 fill-amber-400 text-amber-400" />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-bold tracking-tight text-slate-900">
            {analysisSpeed}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">Avg. Analysis Time</p>
        </div>
      </div>
    </div>
  );
}
