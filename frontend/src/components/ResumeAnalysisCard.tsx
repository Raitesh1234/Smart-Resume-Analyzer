import { FileText, Code2, PenLine, LayoutGrid, ArrowRight } from "lucide-react";

interface ResumeAnalysisCardProps {
  overallScore?: number | null;
  atsScore?: number | null;
  skillsScore?: number | null;
  contentScore?: number | null;
  formattingScore?: number | null;
  onViewDetails?: () => void;
}

export function ResumeAnalysisCard({
  overallScore = 94,
  atsScore = 95,
  skillsScore = 93,
  contentScore = 96,
  formattingScore = 91,
  onViewDetails,
}: ResumeAnalysisCardProps) {
  const currentOverall = overallScore ?? 94;
  const currentAts = atsScore ?? 95;
  const currentSkills = skillsScore ?? 93;
  const currentContent = contentScore ?? 96;
  const currentFormatting = formattingScore ?? 91;

  // SVG Circular Gauge calculation
  const radius = 42;
  const circumference = 2 * Math.PI * radius; // ~263.89
  const strokeDashoffset =
    circumference - (Math.min(100, Math.max(0, currentOverall)) / 100) * circumference;

  function getRating(score: number): { label: string; color: string } {
    if (score >= 90) return { label: "Excellent", color: "bg-emerald-50 text-emerald-700 border-emerald-200" };
    if (score >= 80) return { label: "Strong", color: "bg-teal-50 text-teal-700 border-teal-200" };
    if (score >= 70) return { label: "Good", color: "bg-blue-50 text-blue-700 border-blue-200" };
    return { label: "Needs Polish", color: "bg-amber-50 text-amber-700 border-amber-200" };
  }

  const rating = getRating(currentOverall);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-100">
        <h3 className="text-base font-bold text-slate-900 tracking-tight">
          Your Resume Analysis
        </h3>
        <button
          type="button"
          onClick={onViewDetails}
          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition cursor-pointer"
        >
          <span>View Details</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Main Content: Ring Gauge on Left, Progress Bars on Right */}
      <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Left Column: Ring Gauge */}
        <div className="md:col-span-5 flex flex-col items-center justify-center text-center">
          <div className="relative flex items-center justify-center">
            <svg
              className="h-32 w-32 -rotate-90 transform"
              viewBox="0 0 100 100"
            >
              {/* Background Track */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="stroke-slate-100"
                strokeWidth="8.5"
                fill="transparent"
              />
              {/* Colored Gauge Ring */}
              <circle
                cx="50"
                cy="50"
                r={radius}
                className="stroke-teal-500 transition-all duration-700 ease-out"
                strokeWidth="8.5"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                fill="transparent"
              />
            </svg>

            {/* Inner Content */}
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-3xl font-extrabold tracking-tight text-slate-900">
                {currentOverall}%
              </span>
              <span className="text-[10px] font-semibold text-slate-400">
                Overall Score
              </span>
            </div>
          </div>

          <span
            className={`mt-2.5 inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${rating.color}`}
          >
            {rating.label}
          </span>
        </div>

        {/* Right Column: 4 Progress Bars */}
        <div className="md:col-span-7 space-y-3.5">
          {/* Row 1: ATS Compatibility */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-700">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-blue-50 text-blue-600">
                  <FileText className="h-3.5 w-3.5" />
                </span>
                <span>ATS Compatibility</span>
              </div>
              <span className="font-bold text-slate-900">{currentAts}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-500"
                style={{ width: `${currentAts}%` }}
              />
            </div>
          </div>

          {/* Row 2: Skills & Keywords */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-700">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-purple-50 text-purple-600">
                  <Code2 className="h-3.5 w-3.5" />
                </span>
                <span>Skills &amp; Keywords</span>
              </div>
              <span className="font-bold text-slate-900">{currentSkills}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-purple-600 transition-all duration-500"
                style={{ width: `${currentSkills}%` }}
              />
            </div>
          </div>

          {/* Row 3: Content Quality */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-700">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-teal-50 text-teal-600">
                  <PenLine className="h-3.5 w-3.5" />
                </span>
                <span>Content Quality</span>
              </div>
              <span className="font-bold text-slate-900">{currentContent}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-teal-500 transition-all duration-500"
                style={{ width: `${currentContent}%` }}
              />
            </div>
          </div>

          {/* Row 4: Formatting */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-medium text-slate-700">
                <span className="flex h-5 w-5 items-center justify-center rounded-md bg-sky-50 text-sky-600">
                  <LayoutGrid className="h-3.5 w-3.5" />
                </span>
                <span>Formatting</span>
              </div>
              <span className="font-bold text-slate-900">{currentFormatting}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-500"
                style={{ width: `${currentFormatting}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
