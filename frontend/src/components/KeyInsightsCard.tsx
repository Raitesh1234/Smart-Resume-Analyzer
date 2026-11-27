import { useState } from "react";
import {
  Lightbulb,
  CheckCircle2,
  Info,
  AlertCircle,
  Star,
  ChevronDown,
  Sparkles,
} from "lucide-react";

interface KeyInsightsCardProps {
  matchedSkills?: string[];
  missingSkills?: string[];
  recommendations?: string[];
  targetRole?: string;
  onRoleChange?: (role: string) => void;
  onRunMatch?: (role: string, jobDesc: string) => void;
  loading?: boolean;
}

const ROLES = [
  "Web Developer",
  "Data Analyst",
  "AI Engineer",
  "Cloud Engineer",
] as const;

export function KeyInsightsCard({
  matchedSkills = [],
  missingSkills = [],
  recommendations = [],
  targetRole = "Web Developer",
  onRoleChange,
  onRunMatch,
  loading = false,
}: KeyInsightsCardProps) {
  const [showConfig, setShowConfig] = useState(false);
  const [customRole, setCustomRole] = useState(targetRole);
  const [jobDescription, setJobDescription] = useState("");

  // Determine dynamic insight texts based on actual analysis data or sensible defaults from reference screenshot
  const atsInsight =
    matchedSkills.length > 0
      ? `Your resume is well optimized for ATS systems with ${matchedSkills.length} matching keywords for ${targetRole}.`
      : "Your resume is well optimized for ATS systems.";

  const experienceInsight =
    recommendations.length > 0
      ? recommendations[0]
      : "Consider adding more project details to showcase real-world experience.";

  const keywordInsight =
    missingSkills.length > 0
      ? `Try to include more industry-specific keywords like "${missingSkills
          .slice(0, 3)
          .join('", "')}".`
      : 'Try to include more industry-specific keywords like "Machine Learning", "Data Analysis".';

  const skillInsight =
    matchedSkills.length > 0
      ? `Your skills section is strong (${matchedSkills.slice(0, 4).join(", ")})!`
      : "Your skills section is strong!";

  function handleTriggerAnalysis() {
    if (onRunMatch) {
      onRunMatch(customRole, jobDescription);
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-50 text-amber-500">
            <Lightbulb className="h-4 w-4 fill-amber-400 text-amber-400" />
          </div>
          <h3 className="text-base font-bold text-slate-900 tracking-tight">
            Key Insights
          </h3>
        </div>

        {onRunMatch && (
          <button
            type="button"
            onClick={() => setShowConfig((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-indigo-600 transition cursor-pointer"
          >
            <span>Target Role ({customRole})</span>
            <ChevronDown
              className={`h-3 w-3 transition-transform ${
                showConfig ? "rotate-180" : ""
              }`}
            />
          </button>
        )}
      </div>

      {/* Role Config Panel (Expandable) */}
      {showConfig && onRunMatch && (
        <div className="my-3.5 rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 space-y-3">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700">
              Select Target Role
            </span>
            <div className="flex flex-wrap gap-1.5">
              {ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setCustomRole(r);
                    if (onRoleChange) onRoleChange(r);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    customRole === r
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[11px] font-medium text-slate-500">
              Optional Job Description
            </span>
            <textarea
              rows={2}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste job posting requirements to evaluate exact ATS fit..."
              className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <button
            type="button"
            onClick={handleTriggerAnalysis}
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-indigo-600 py-1.5 px-3 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{loading ? "Matching ATS..." : "Update Insights For Role"}</span>
          </button>
        </div>
      )}

      {/* 4 Colored Alert Cards matching Screenshot */}
      <div className="mt-4 space-y-2.5">
        {/* Row 1: Green Checkmark */}
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/70 p-3 flex items-start gap-3 transition">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
          <p className="text-xs text-emerald-900 leading-relaxed font-normal">
            {atsInsight}
          </p>
        </div>

        {/* Row 2: Blue Info */}
        <div className="rounded-xl border border-blue-100 bg-blue-50/70 p-3 flex items-start gap-3 transition">
          <Info className="h-4 w-4 shrink-0 text-blue-600 mt-0.5" />
          <p className="text-xs text-blue-900 leading-relaxed font-normal">
            {experienceInsight}
          </p>
        </div>

        {/* Row 3: Amber Alert */}
        <div className="rounded-xl border border-amber-100 bg-amber-50/70 p-3 flex items-start gap-3 transition">
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
          <p className="text-xs text-amber-900 leading-relaxed font-normal">
            {keywordInsight}
          </p>
        </div>

        {/* Row 4: Purple Star */}
        <div className="rounded-xl border border-purple-100 bg-purple-50/60 p-3 flex items-start gap-3 transition">
          <Star className="h-4 w-4 shrink-0 text-purple-600 mt-0.5 fill-purple-100" />
          <p className="text-xs text-purple-900 leading-relaxed font-normal">
            {skillInsight}
          </p>
        </div>
      </div>
    </div>
  );
}
