import { Upload, PlayCircle, Sparkles } from "lucide-react";

interface HeroBannerProps {
  onUploadClick: () => void;
  onViewDemoClick: () => void;
  displayScore?: number | null;
}

export function HeroBanner({
  onUploadClick,
  onViewDemoClick,
  displayScore = 95,
}: HeroBannerProps) {
  const scoreToShow = displayScore ?? 95;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-indigo-100/80 bg-gradient-to-r from-blue-50/90 via-indigo-50/70 to-purple-100/60 p-6 sm:p-8 lg:p-10 shadow-xs">
      {/* Decorative Sparkles in background */}
      <div className="pointer-events-none absolute top-6 right-1/3 text-indigo-300 opacity-60">
        <Sparkles className="h-6 w-6" />
      </div>
      <div className="pointer-events-none absolute bottom-4 left-1/2 text-purple-300 opacity-40">
        <Sparkles className="h-4 w-4" />
      </div>

      <div className="flex flex-col md:flex-row items-center justify-between gap-8 relative z-10">
        {/* Left Column: Heading and Actions */}
        <div className="max-w-xl space-y-4 text-left">
          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Smart AI Resume Analyzer
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-lg">
            Upload your resume, get instant AI-powered feedback, and take the
            next step in your career!
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={onUploadClick}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 active:scale-[0.99] cursor-pointer"
            >
              <Upload className="h-4 w-4" />
              <span>Upload Resume</span>
            </button>

            <button
              type="button"
              onClick={onViewDemoClick}
              className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-white/90 px-4 py-2.5 text-xs sm:text-sm font-semibold text-indigo-700 shadow-2xs transition hover:bg-white active:scale-[0.99] cursor-pointer"
            >
              <PlayCircle className="h-4 w-4 text-indigo-600" />
              <span>View Demo</span>
            </button>
          </div>
        </div>

        {/* Right Column: Illustrated Resume Mockup & Floating Score Card */}
        <div className="relative flex shrink-0 items-center justify-center pt-2 sm:pt-0">
          {/* Angled White Resume Card */}
          <div className="relative w-48 sm:w-56 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl transform rotate-2 hover:rotate-0 transition-transform duration-300">
            {/* Header of Resume Mockup */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div className="flex items-center gap-2">
                <div className="h-7 w-7 rounded-full bg-slate-200" />
                <div className="space-y-1">
                  <div className="h-2 w-14 rounded-full bg-slate-300" />
                  <div className="h-1.5 w-10 rounded-full bg-slate-200" />
                </div>
              </div>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[9px] font-bold text-indigo-600 tracking-wider">
                RESUME
              </span>
            </div>

            {/* Skeleton Content Lines */}
            <div className="mt-3 space-y-2">
              <div className="h-2 w-full rounded-full bg-slate-100" />
              <div className="h-2 w-4/5 rounded-full bg-slate-100" />
              <div className="h-2 w-5/6 rounded-full bg-slate-100" />
              <div className="h-2 w-3/4 rounded-full bg-slate-100" />
              <div className="h-2 w-2/3 rounded-full bg-slate-100" />
            </div>

            {/* Floating Score Badge on Top of Resume */}
            <div className="absolute -top-3 -right-4 sm:-right-8 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-lg text-center backdrop-blur-xs">
              <div className="text-xl font-extrabold text-teal-600 tracking-tight">
                {scoreToShow}%
              </div>
              <div className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                Overall Score
              </div>
            </div>

            {/* Upward Curved Cyan Arrow SVG */}
            <div className="absolute -bottom-2 -right-6 pointer-events-none text-cyan-500">
              <svg
                className="w-14 h-12"
                viewBox="0 0 70 50"
                fill="none"
                stroke="currentColor"
              >
                <path
                  d="M 12 42 C 26 40, 48 32, 58 14"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                <polyline
                  points="46,12 59,12 59,25"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
