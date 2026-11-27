import { useState } from "react";
import {
  Sparkles,
  Briefcase,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import type { ResumeItem, JobMatchResponse } from "@/lib/api";

interface AnalyzeResumeSectionProps {
  resumes: ResumeItem[];
  selectedResume: ResumeItem | null;
  onSelectResume: (id: string) => void;
  targetRole: string;
  onRoleChange: (role: string) => void;
  onRunMatch: (role: string, jobDesc: string) => void;
  analyzing: boolean;
  latestMatch: JobMatchResponse | null;
  onOptimize: (analysisId: string) => void;
}

const CAPSTONE_ROLES = [
  "Web Developer",
  "Data Analyst",
  "AI Engineer",
  "Cloud Engineer",
] as const;

const ROLE_TEMPLATES: Record<string, string> = {
  "Web Developer":
    "Seeking a Web Developer proficient in React, TypeScript, JavaScript, HTML, CSS, Tailwind, Node.js, REST APIs, Git, and automated testing.",
  "Data Analyst":
    "Seeking a Data Analyst proficient in Python, SQL, PostgreSQL, Pandas, NumPy, Data Visualization, Excel, Statistics, and reporting.",
  "AI Engineer":
    "Seeking an AI Engineer with expertise in Python, PyTorch, TensorFlow, Machine Learning, Deep Learning, LLMs, NLP, APIs, and Docker.",
  "Cloud Engineer":
    "Seeking a Cloud Engineer experienced in AWS, Docker, Kubernetes, Linux, Terraform, CI/CD, Python, Bash, and cloud security monitoring.",
};

export function AnalyzeResumeSection({
  resumes,
  selectedResume,
  onSelectResume,
  targetRole,
  onRoleChange,
  onRunMatch,
  analyzing,
  latestMatch,
  onOptimize,
}: AnalyzeResumeSectionProps) {
  const [jobTitle, setJobTitle] = useState(targetRole);
  const [jobDescription, setJobDescription] = useState(
    ROLE_TEMPLATES[targetRole] || ROLE_TEMPLATES["Web Developer"]
  );

  function handleRoleSelect(role: string) {
    setJobTitle(role);
    onRoleChange(role);
    if (ROLE_TEMPLATES[role]) {
      setJobDescription(ROLE_TEMPLATES[role]);
    }
  }

  function handleStartAnalysis() {
    onRunMatch(jobTitle, jobDescription);
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Sparkles className="h-4 w-4" />
            </span>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              ATS Job Description Matching &amp; Skill Gap Analysis
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Compare candidate skills against industry requirements to calculate ATS percentage and identify keyword gaps.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Controls */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-5">
          {/* Resume Selection */}
          <div className="space-y-1.5">
            <label
              htmlFor="resume-select"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Select Resume to Evaluate
            </label>
            {resumes.length === 0 ? (
              <p className="text-xs text-amber-600">
                Please upload a resume first before running matching.
              </p>
            ) : (
              <select
                id="resume-select"
                value={selectedResume?.id || ""}
                onChange={(e) => onSelectResume(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-xs sm:text-sm font-medium text-slate-800 focus:border-indigo-500 focus:bg-white focus:outline-none"
              >
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.filename} {r.score ? `(${r.score}/100)` : ""}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Target Role Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700">
              Target Position
            </label>
            <div className="flex flex-wrap gap-1.5">
              {CAPSTONE_ROLES.map((role) => (
                <button
                  key={role}
                  type="button"
                  onClick={() => handleRoleSelect(role)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    jobTitle === role
                      ? "bg-indigo-600 text-white shadow-2xs"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {role}
                </button>
              ))}
            </div>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Or enter a custom role (e.g. Senior Backend Engineer)"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 p-2.5 text-xs text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          {/* Job Description Textarea */}
          <div className="space-y-1.5">
            <label
              htmlFor="job-description-text"
              className="block text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              Job Posting Description
            </label>
            <textarea
              id="job-description-text"
              rows={5}
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder="Paste job requirements or role details here..."
              className="w-full rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          {/* Run Analysis Action */}
          <button
            type="button"
            onClick={handleStartAnalysis}
            disabled={analyzing || !selectedResume || jobDescription.trim().length < 10}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-5 py-3 text-sm font-semibold text-white shadow-xs transition hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            <span>{analyzing ? "Running ATS Match..." : "Run ATS Match Analysis"}</span>
          </button>
        </div>

        {/* Right Column: Live Match Results */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
          {!latestMatch ? (
            <div className="py-20 text-center space-y-3">
              <Briefcase className="mx-auto h-12 w-12 text-slate-300" />
              <p className="text-sm font-bold text-slate-800">
                Ready for ATS Evaluation
              </p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Select your resume and target role on the left, then click &ldquo;Run ATS Match Analysis&rdquo; to see your transparent compatibility breakdown.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Score Strip */}
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/50 p-4 sm:p-5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                    ATS Match Score
                  </span>
                  <div className="text-3xl font-extrabold text-indigo-900 mt-0.5">
                    {Math.round(latestMatch.match_score)}%
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    Matched {latestMatch.matching_skills.length} of {latestMatch.total_job_skills} required job skills.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onOptimize(latestMatch.analysis_id)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>AI Optimize</span>
                </button>
              </div>

              {/* Skills Breakdown */}
              <div className="space-y-3">
                {/* Matched Skills */}
                <div className="rounded-xl border border-emerald-100 bg-emerald-50/40 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span>Matched Skills ({latestMatch.matching_skills.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {latestMatch.matching_skills.length > 0 ? (
                      latestMatch.matching_skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-emerald-100/80 px-2 py-0.5 text-xs font-semibold text-emerald-800"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500 italic">None detected</span>
                    )}
                  </div>
                </div>

                {/* Missing Skills */}
                <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
                    <AlertCircle className="h-4 w-4 text-amber-600" />
                    <span>Missing Keywords / Gaps ({latestMatch.missing_skills.length})</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {latestMatch.missing_skills.length > 0 ? (
                      latestMatch.missing_skills.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800"
                        >
                          {s}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-500 italic">None — full coverage!</span>
                    )}
                  </div>
                </div>

                {/* Recommendations */}
                {latestMatch.recommendations.length > 0 && (
                  <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Improvement Recommendations
                    </span>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-slate-600">
                      {latestMatch.recommendations.map((rec, idx) => (
                        <li key={idx}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
