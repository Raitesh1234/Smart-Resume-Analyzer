import { useState } from "react";
import {
  Sparkles,
  X,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import type { ResumeOptimizationResponse } from "@/lib/api";

interface AiOptimizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: ResumeOptimizationResponse | null;
  loading: boolean;
  onRetry?: () => void;
}

export function AiOptimizationModal({
  isOpen,
  onClose,
  data,
  loading,
  onRetry,
}: AiOptimizationModalProps) {
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (!isOpen) return null;

  function copyText(text: string, isSummary: boolean, index?: number) {
    void navigator.clipboard.writeText(text);
    if (isSummary) {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2000);
    } else if (typeof index === "number") {
      setCopiedIndex(index);
      setTimeout(() => setCopiedIndex(null), 2000);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/40 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] flex flex-col justify-between overflow-hidden">
        {/* Header */}
        <div className="flex items-start justify-between pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-50 text-purple-600 shadow-xs">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">
                  AI Resume Optimization
                </h3>
                {data && (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-wide uppercase ${
                      data.source === "gemini-ai"
                        ? "bg-purple-100 text-purple-800 border border-purple-200"
                        : "bg-blue-100 text-blue-800 border border-blue-200"
                    }`}
                  >
                    {data.source === "gemini-ai" ? "Google Gemini AI" : "Template Fallback"}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Tailored for:{" "}
                <span className="font-semibold text-slate-800">
                  {data?.job_title || "Target Position"}
                </span>{" "}
                {data?.target_company ? `at ${data.target_company}` : ""}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="mt-5 overflow-y-auto space-y-6 pr-1 flex-1">
          {loading ? (
            <div className="py-16 text-center space-y-4">
              <div className="mx-auto h-10 w-10 animate-spin rounded-full border-3 border-indigo-600 border-t-transparent" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-slate-800">
                  Generating AI Tailored Suggestions...
                </p>
                <p className="text-xs text-slate-500">
                  Analyzing skills, structuring impact bullets, and ensuring truthfulness.
                </p>
              </div>
            </div>
          ) : !data ? (
            <div className="py-12 text-center space-y-3">
              <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
              <p className="text-sm font-medium text-slate-800">
                No optimization data available yet.
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Run an ATS match analysis first, then generate tailored recommendations.
              </p>
              {onRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="mt-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 cursor-pointer"
                >
                  Generate AI Improvements
                </button>
              )}
            </div>
          ) : (
            <>
              {/* Section 1: Optimized Summary */}
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    <span>Tailored Professional Summary</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(data.optimized_summary, true)}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 transition cursor-pointer"
                  >
                    {copiedSummary ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        <span>Copy Summary</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed bg-white p-3.5 rounded-xl border border-indigo-100/70">
                  {data.optimized_summary}
                </p>
              </div>

              {/* Section 2: Bullet Point Improvements */}
              {data.bullet_point_improvements &&
                data.bullet_point_improvements.length > 0 && (
                  <div className="space-y-3">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>Impact-Driven Bullet Rewrites (STAR Method)</span>
                    </h4>

                    <div className="space-y-3">
                      {data.bullet_point_improvements.map((bullet, idx) => (
                        <div
                          key={idx}
                          className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 space-y-2.5"
                        >
                          {/* Original */}
                          <div className="space-y-1">
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                              Original Bullet
                            </span>
                            <p className="text-xs text-slate-600 italic bg-white/70 p-2 rounded-lg border border-slate-100">
                              &ldquo;{bullet.original_bullet}&rdquo;
                            </p>
                          </div>

                          {/* Suggested Rewrite */}
                          <div className="space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-indigo-600 uppercase tracking-wider flex items-center gap-1">
                                <ArrowRight className="h-3 w-3" />
                                <span>High-Impact AI Rewrite</span>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  copyText(bullet.improved_bullet, false, idx)
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 hover:text-indigo-600 transition cursor-pointer"
                              >
                                {copiedIndex === idx ? (
                                  <>
                                    <Check className="h-3 w-3 text-emerald-600" />
                                    <span>Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-3 w-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <p className="text-xs sm:text-sm font-medium text-slate-900 bg-white p-2.5 rounded-lg border border-indigo-100">
                              {bullet.improved_bullet}
                            </p>
                          </div>

                          {/* Rationale */}
                          {bullet.rationale && (
                            <p className="text-[11px] text-slate-500">
                              <span className="font-semibold text-slate-700">
                                Rationale:
                              </span>{" "}
                              {bullet.rationale}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Section 3: Ethical Skills Gap Guidance */}
              {data.skills_gap_guidance &&
                data.skills_gap_guidance.length > 0 && (
                  <div className="rounded-2xl border border-amber-100 bg-amber-50/40 p-4 space-y-2.5">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-amber-600" />
                      <span>Ethical Skills Gap Guidance</span>
                    </h4>
                    <div className="space-y-2">
                      {data.skills_gap_guidance.map((gap, i) => (
                        <div
                          key={i}
                          className="text-xs text-amber-950 bg-white/80 p-2.5 rounded-xl border border-amber-100"
                        >
                          <span className="font-bold text-amber-800">
                            {gap.skill}:
                          </span>{" "}
                          {gap.guidance}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

              {/* Section 4: General Tips */}
              {data.general_tips && data.general_tips.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-blue-600" />
                    <span>General ATS Strategy Tips</span>
                  </h4>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                    {data.general_tips.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
