import { useState } from "react";
import { PlayCircle, HelpCircle, CheckCircle2, ChevronDown } from "lucide-react";

interface InterviewPrepSectionProps {
  targetRole: string;
  matchedSkills?: string[];
  missingSkills?: string[];
  onStartQuiz?: () => void;
}

interface Question {
  id: string;
  category: string;
  question: string;
  answerGuide: string;
  keySkills: string[];
}

export function InterviewPrepSection({
  targetRole,
  matchedSkills = [],
}: InterviewPrepSectionProps) {
  const [openId, setOpenId] = useState<string | null>("q1");

  const primarySkill = matchedSkills[0] || "Python / JavaScript";
  const secondarySkill = matchedSkills[1] || "Database & APIs";

  const questions: Question[] = [
    {
      id: "q1",
      category: "Technical Architecture",
      question: `How would you architect a scalable backend service using ${primarySkill} for production workloads?`,
      answerGuide:
        "Structure your answer using the STAR format: Explain asynchronous request handling, stateless API design, connection pooling with database drivers, caching layers (Redis), and horizontal autoscaling behind a load balancer.",
      keySkills: [primarySkill, "Scalability", "System Design"],
    },
    {
      id: "q2",
      category: "Data & Performance",
      question: `Describe a situation where you diagnosed and optimized a slow API query or database bottleneck with ${secondarySkill}.`,
      answerGuide:
        "Discuss using EXPLAIN ANALYZE for query plans, adding composite indices, reducing N+1 query problems through eager loading, and monitoring slow query logs.",
      keySkills: [secondarySkill, "Performance Tuning", "Indexing"],
    },
    {
      id: "q3",
      category: "Behavioral & Leadership",
      question: `Tell me about a challenging project deadline where requirements changed late in the sprint.`,
      answerGuide:
        "Focus on proactive communication with product stakeholders, ruthless prioritization of MVP deliverables, maintaining test coverage, and preventing technical debt through modular refactoring.",
      keySkills: ["Communication", "Agile", "Ownership"],
    },
    {
      id: "q4",
      category: "ATS & Job Alignment",
      question: `What specific tools and frameworks make you well-prepared for the ${targetRole} position?`,
      answerGuide:
        `Connect your resume highlights directly with the role requirements: mention your experience with ${matchedSkills.slice(0, 4).join(", ") || "full-stack technologies"}, version control, and CI/CD pipelines.`,
      keySkills: [targetRole, "Modern Tooling", "Best Practices"],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <PlayCircle className="h-4 w-4" />
            </span>
            <h2 className="text-lg font-bold text-slate-900 tracking-tight">
              Interview Prep &amp; Q&amp;A Simulator
            </h2>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Role-tailored technical and behavioral practice questions for{" "}
            <span className="font-semibold text-slate-800">{targetRole}</span> based on your resume skills.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 border border-emerald-200/60">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            <span>AI Prepared</span>
          </span>
        </div>
      </div>

      {/* Questions Accordion List */}
      <div className="space-y-3">
        {questions.map((q) => {
          const isOpen = openId === q.id;
          return (
            <div
              key={q.id}
              className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden transition"
            >
              <button
                type="button"
                onClick={() => setOpenId(isOpen ? null : q.id)}
                className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-slate-50/70 transition cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-purple-50 text-purple-600 mt-0.5">
                    <HelpCircle className="h-4 w-4" />
                  </div>
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-purple-700">
                      {q.category}
                    </span>
                    <h3 className="text-xs sm:text-sm font-semibold text-slate-900 mt-0.5">
                      {q.question}
                    </h3>
                  </div>
                </div>

                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                    isOpen ? "rotate-180 text-indigo-600" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className="border-t border-slate-100 bg-slate-50/50 p-4 sm:p-5 space-y-3">
                  <div className="space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Recommended Answer Strategy (STAR Method)
                    </span>
                    <p className="text-xs sm:text-sm text-slate-700 leading-relaxed bg-white p-3.5 rounded-xl border border-slate-200/70">
                      {q.answerGuide}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Target Competencies:
                    </span>
                    {q.keySkills.map((sk) => (
                      <span
                        key={sk}
                        className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
