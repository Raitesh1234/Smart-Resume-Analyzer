import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import {
  CheckCircle2,
  AlertCircle,
  Download,
  Sparkles,
  FileText,
  Code2,
} from "lucide-react";
import {
  ApiError,
  fetchResumes,
  fetchResumeDetails,
  uploadResumeFile,
  matchJobDescription,
  optimizeResume,
  type ResumeItem,
  type UserProfile,
  type JobMatchResponse,
  type ResumeOptimizationResponse,
} from "@/lib/api";
import { Sidebar, type NavSection } from "./Sidebar";
import { TopHeader } from "./TopHeader";
import { HeroBanner } from "./HeroBanner";
import { MetricStrip } from "./MetricStrip";
import { ResumeAnalysisCard } from "./ResumeAnalysisCard";
import { KeyInsightsCard } from "./KeyInsightsCard";
import { QuickActionsCard } from "./QuickActionsCard";
import { RecentActivityCard, type ActivityItem } from "./RecentActivityCard";
import { AiOptimizationModal } from "./AiOptimizationModal";
import { MyResumesSection } from "./MyResumesSection";
import { AnalyzeResumeSection } from "./AnalyzeResumeSection";
import { InterviewPrepSection } from "./InterviewPrepSection";
import { SettingsSection } from "./SettingsSection";

interface DashboardViewProps {
  user: UserProfile;
  onLogout: () => void;
}

const DEFAULT_JOB_DESC =
  "Looking for a qualified developer with experience in React, TypeScript, Python, REST APIs, Git, database management, and modern software engineering best practices.";

export function DashboardView({ user, onLogout }: DashboardViewProps) {
  const [activeSection, setActiveSection] = useState<NavSection>("dashboard");
  const [searchQuery, setSearchQuery] = useState("");
  const [resumes, setResumes] = useState<ResumeItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [targetRole, setTargetRole] = useState<string>("Web Developer");
  const [loadingList, setLoadingList] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [optimizing, setOptimizing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showJsonInspector, setShowJsonInspector] = useState(false);

  // AI Optimization Modal state
  const [optimizationModalOpen, setOptimizationModalOpen] = useState(false);
  const [optimizationData, setOptimizationData] =
    useState<ResumeOptimizationResponse | null>(null);

  // Latest ATS Match Response
  const [latestMatch, setLatestMatch] = useState<JobMatchResponse | null>(null);

  // Recent Activities
  const [activities, setActivities] = useState<ActivityItem[]>([
    {
      id: "act-1",
      text: "You analyzed a resume",
      timestamp: "2 hours ago",
    },
    {
      id: "act-2",
      text: "You viewed career insights",
      timestamp: "1 day ago",
    },
    {
      id: "act-3",
      text: "You completed an interview practice quiz",
      timestamp: "2 days ago",
    },
  ]);

  // Hidden file input ref
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Load resumes on mount
  const loadResumes = useCallback(async () => {
    setLoadingList(true);
    setErrorMessage(null);
    try {
      const items = await fetchResumes();
      setResumes(items);
      if (items.length > 0) {
        setSelectedId((prev) => prev ?? items[0].id);
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onLogout();
        return;
      }
      setErrorMessage(
        err instanceof ApiError ? err.detail : "Failed to load resumes."
      );
    } finally {
      setLoadingList(false);
    }
  }, [onLogout]);

  useEffect(() => {
    void loadResumes();
  }, [loadResumes]);

  // Active selected resume
  const selectedResume = useMemo(() => {
    return (
      resumes.find((item) => item.id === selectedId) ?? resumes[0] ?? null
    );
  }, [resumes, selectedId]);

  // If selected resume has no detailed score yet, fetch details in background
  useEffect(() => {
    if (
      selectedResume &&
      selectedResume.score === undefined &&
      selectedResume.matched_skills === undefined
    ) {
      void fetchResumeDetails(selectedResume.id)
        .then((details) => {
          if (details.parsed_data) {
            const pd = details.parsed_data as Record<string, unknown>;
            const skills = (pd.skills || pd.matched_skills || []) as string[];
            setResumes((prev) =>
              prev.map((r) =>
                r.id === details.id
                  ? {
                      ...r,
                      raw_text: details.raw_text,
                      parsed_data: details.parsed_data,
                      matched_skills: skills,
                    }
                  : r
              )
            );
          }
        })
        .catch(() => {
          // Non-blocking detail fetch
        });
    }
  }, [selectedResume]);

  // Average score
  const averageScore = useMemo(() => {
    const scored = resumes.filter(
      (r): r is ResumeItem & { score: number } => typeof r.score === "number"
    );
    if (scored.length === 0) return null;
    const sum = scored.reduce((acc, curr) => acc + curr.score, 0);
    return Math.round(sum / scored.length);
  }, [resumes]);

  // Analysis metrics derived from real data or reference fallbacks
  const analysisMetrics = useMemo(() => {
    const obj = latestMatch;
    const resumeScore =
      typeof selectedResume?.score === "number"
        ? Math.round(selectedResume.score)
        : null;

    const atsScore =
      obj && typeof obj.match_score === "number"
        ? Math.round(obj.match_score)
        : resumeScore;

    const matchingSkills = obj?.matching_skills || selectedResume?.matched_skills || [];
    const missingSkills = obj?.missing_skills || [];
    const recommendations = obj?.recommendations || selectedResume?.suggestions || [];

    // Sub-scores
    const skillsScore = atsScore ? Math.min(100, Math.max(60, atsScore - 2)) : 93;
    const contentScore = resumeScore ? Math.min(100, Math.max(65, resumeScore + 2)) : 96;
    const formattingScore = resumeScore ? Math.min(100, Math.max(70, resumeScore - 3)) : 91;

    return {
      overallScore: atsScore ?? resumeScore ?? 94,
      atsScore: atsScore ?? 95,
      skillsScore,
      contentScore,
      formattingScore,
      matchingSkills,
      missingSkills,
      recommendations,
    };
  }, [selectedResume, latestMatch]);

  // Upload file handler
  function triggerUploadDialog() {
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const created = await uploadResumeFile(file);
      setResumes((prev) => [created, ...prev]);
      setSelectedId(created.id);
      setStatusMessage(
        `Uploaded and parsed "${created.filename}" successfully (Calculated Score: ${created.score ?? 0}/100).`
      );

      // Prepend to activity timeline
      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          text: `You uploaded "${created.filename}"`,
          timestamp: "Just now",
        },
        ...prev,
      ]);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError ? err.detail : "Failed to upload resume."
      );
    } finally {
      setUploading(false);
    }
  }

  // ATS Matching Handler
  async function handleRunMatch(roleToMatch?: string, jobDescToMatch?: string) {
    if (!selectedResume) {
      setErrorMessage("Please select or upload a resume first.");
      return;
    }

    const title = roleToMatch?.trim() || targetRole;
    const desc =
      jobDescToMatch?.trim() && jobDescToMatch.trim().length >= 10
        ? jobDescToMatch.trim()
        : DEFAULT_JOB_DESC;

    setAnalyzing(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const matchResult = await matchJobDescription({
        resume_id: selectedResume.id,
        job_title: title,
        job_description: desc,
      });

      setLatestMatch(matchResult);
      setTargetRole(title);

      // Update resume item in state
      setResumes((prev) =>
        prev.map((r) =>
          r.id === selectedResume.id
            ? {
                ...r,
                analysis: matchResult,
                matched_skills: matchResult.matching_skills,
                suggestions: matchResult.recommendations,
              }
            : r
        )
      );

      setStatusMessage(
        `ATS Match completed for "${selectedResume.filename}" against "${title}" (${Math.round(
          matchResult.match_score
        )}% match).`
      );

      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          text: `You analyzed resume for ${title} (${Math.round(
            matchResult.match_score
          )}%)`,
          timestamp: "Just now",
        },
        ...prev,
      ]);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "ATS Job Matching request failed."
      );
    } finally {
      setAnalyzing(false);
    }
  }

  // AI Optimization Handler
  async function handleOptimize(analysisId?: string) {
    let targetAnalysisId = analysisId || latestMatch?.analysis_id;

    if (!targetAnalysisId) {
      if (!selectedResume) {
        setErrorMessage("Please select or upload a resume first.");
        return;
      }

      // Auto-trigger match first to obtain an analysis_id
      setOptimizing(true);
      setErrorMessage(null);
      try {
        const matchResult = await matchJobDescription({
          resume_id: selectedResume.id,
          job_title: targetRole,
          job_description: DEFAULT_JOB_DESC,
        });
        setLatestMatch(matchResult);
        targetAnalysisId = matchResult.analysis_id;
      } catch (err) {
        setOptimizing(false);
        setErrorMessage(
          err instanceof ApiError
            ? err.detail
            : "Failed to initialize match for AI optimization."
        );
        return;
      }
    }

    setOptimizing(true);
    setErrorMessage(null);
    setOptimizationModalOpen(true);

    try {
      const optResult = await optimizeResume(targetAnalysisId);
      setOptimizationData(optResult);
      setStatusMessage(
        `AI Resume Tailoring generated via ${
          optResult.source === "gemini-ai" ? "Google Gemini" : "Fallback Engine"
        }.`
      );

      setActivities((prev) => [
        {
          id: `act-${Date.now()}`,
          text: `You generated AI tailored improvements (${optResult.source})`,
          timestamp: "Just now",
        },
        ...prev,
      ]);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Failed to generate AI optimization."
      );
    } finally {
      setOptimizing(false);
    }
  }

  // Demo Handler
  function handleViewDemo() {
    if (selectedResume) {
      void handleRunMatch(targetRole, DEFAULT_JOB_DESC);
    } else {
      setStatusMessage(
        "Demo metrics displayed! Upload your resume with the 'Upload Resume' button to see your live personalized scores."
      );
    }
  }

  // Export JSON Report
  function handleDownloadReport(resumeToExport?: ResumeItem) {
    const target = resumeToExport || selectedResume;
    if (!target) return;

    const report = {
      generated_at: new Date().toISOString(),
      candidate_name: user.full_name || user.email,
      candidate_email: user.email,
      resume_id: target.id,
      resume_filename: target.filename,
      target_role: targetRole,
      resume_score_out_of_100: target.score ?? analysisMetrics.overallScore,
      ats_compatibility_score: analysisMetrics.atsScore,
      matched_skills: analysisMetrics.matchingSkills,
      missing_skills: analysisMetrics.missingSkills,
      improvement_suggestions: analysisMetrics.recommendations,
      latest_match_details: latestMatch,
      optimization_preview: optimizationData,
      raw_payload: target.parsed_data ?? null,
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${target.filename.replace(/\.[^.]+$/, "")}-ats-report.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex text-slate-900 font-sans antialiased">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Left Sidebar */}
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        onLogout={onLogout}
      />

      {/* Main App Container */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <TopHeader
          user={user}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onLogout={onLogout}
          notificationCount={1}
        />

        {/* Scrollable Content Body */}
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* Uploading Status Banner */}
          {uploading && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-indigo-200 bg-indigo-50/90 px-4 py-3 text-xs sm:text-sm font-semibold text-indigo-900 shadow-2xs">
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
              <span>Uploading, validating, and extracting resume text...</span>
            </div>
          )}

          {/* Initial Loading Indicator */}
          {loadingList && resumes.length === 0 && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-500 shadow-2xs">
              <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-400 border-t-transparent" />
              <span>Syncing resumes from workspace...</span>
            </div>
          )}

          {/* Notifications / Alerts */}
          {statusMessage && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/90 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-900 shadow-2xs">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{statusMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                className="text-emerald-700 hover:text-emerald-900 text-xs cursor-pointer font-bold"
              >
                &times;
              </button>
            </div>
          )}

          {errorMessage && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-xs sm:text-sm font-semibold text-rose-900 shadow-2xs"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{errorMessage}</span>
              </div>
              <button
                type="button"
                onClick={() => setErrorMessage(null)}
                className="text-rose-700 hover:text-rose-900 text-xs cursor-pointer font-bold"
              >
                &times;
              </button>
            </div>
          )}

          {/* Section: Dashboard (The Screenshot Layout) */}
          {activeSection === "dashboard" && (
            <div className="space-y-6">
              {/* 1. Hero Banner */}
              <HeroBanner
                onUploadClick={triggerUploadDialog}
                onViewDemoClick={handleViewDemo}
                displayScore={analysisMetrics.overallScore}
              />

              {/* 2. 4-Card KPI Metric Strip */}
              <MetricStrip
                resumesCount={resumes.length}
                averageScore={averageScore}
                tipsCount={analysisMetrics.recommendations.length}
                analysisSpeed={analyzing ? "Analyzing..." : "5s"}
              />

              {/* 3. Row 2: Your Resume Analysis & Key Insights */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <ResumeAnalysisCard
                  overallScore={analysisMetrics.overallScore}
                  atsScore={analysisMetrics.atsScore}
                  skillsScore={analysisMetrics.skillsScore}
                  contentScore={analysisMetrics.contentScore}
                  formattingScore={analysisMetrics.formattingScore}
                  onViewDetails={() => setActiveSection("analyze")}
                />

                <KeyInsightsCard
                  matchedSkills={analysisMetrics.matchingSkills}
                  missingSkills={analysisMetrics.missingSkills}
                  recommendations={analysisMetrics.recommendations}
                  targetRole={targetRole}
                  onRoleChange={setTargetRole}
                  onRunMatch={handleRunMatch}
                  loading={analyzing}
                />
              </div>

              {/* 4. Row 3: Quick Actions & Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <QuickActionsCard
                  onUploadClick={triggerUploadDialog}
                  onGetAiSuggestions={() => void handleOptimize()}
                  onExploreCareerPaths={() => setActiveSection("analyze")}
                  onPracticeInterview={() => setActiveSection("interview")}
                />

                <RecentActivityCard
                  activities={activities}
                  onSeeAll={() => setActiveSection("my-resumes")}
                />
              </div>

              {/* Quick Resume Selector & Report Export Card */}
              {selectedResume && (
                <div className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        Active Resume:{" "}
                        <span className="text-indigo-600">
                          {selectedResume.filename}
                        </span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {typeof selectedResume.score === "number"
                          ? `Evaluated Score: ${Math.round(selectedResume.score)}/100`
                          : "Ready for ATS Analysis"}{" "}
                        &bull; Target: {targetRole}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowJsonInspector((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
                    >
                      <Code2 className="h-3.5 w-3.5 text-slate-500" />
                      <span>{showJsonInspector ? "Hide Payload" : "Inspect Payload"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDownloadReport(selectedResume)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700 transition cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Export JSON Report</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Expandable JSON Inspector */}
              {showJsonInspector && selectedResume && (
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Raw Analysis &amp; Parsed Payload
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowJsonInspector(false)}
                      className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <pre className="max-h-72 overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-4 text-[11px] leading-relaxed text-slate-800">
                    {JSON.stringify(
                      {
                        resume_id: selectedResume.id,
                        filename: selectedResume.filename,
                        score: selectedResume.score,
                        matched_skills: selectedResume.matched_skills,
                        analysis: selectedResume.analysis ?? latestMatch,
                        parsed_data: selectedResume.parsed_data,
                      },
                      null,
                      2
                    )}
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* Section: Analyze Resume */}
          {activeSection === "analyze" && (
            <AnalyzeResumeSection
              resumes={resumes}
              selectedResume={selectedResume}
              onSelectResume={setSelectedId}
              targetRole={targetRole}
              onRoleChange={setTargetRole}
              onRunMatch={handleRunMatch}
              analyzing={analyzing}
              latestMatch={latestMatch}
              onOptimize={(analysisId) => void handleOptimize(analysisId)}
            />
          )}

          {/* Section: My Resumes */}
          {activeSection === "my-resumes" && (
            <MyResumesSection
              resumes={resumes}
              selectedId={selectedId}
              onSelectResume={setSelectedId}
              onUploadClick={triggerUploadDialog}
              onAnalyzeClick={(id) => {
                setSelectedId(id);
                setActiveSection("analyze");
              }}
              onDownloadReport={handleDownloadReport}
              onResumeUpdated={(updated) => {
                setResumes((prev) =>
                  prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item))
                );
              }}
              onResumeDeleted={(deletedId) => {
                setResumes((prev) => {
                  const remaining = prev.filter((item) => item.id !== deletedId);
                  setSelectedId((curr) =>
                    curr === deletedId ? (remaining[0]?.id ?? null) : curr
                  );
                  return remaining;
                });
              }}
              searchQuery={searchQuery}
            />
          )}

          {/* Section: Career Insights */}
          {activeSection === "insights" && (
            <div className="space-y-6">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-purple-50 text-purple-600">
                      <Sparkles className="h-4 w-4" />
                    </span>
                    <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                      Career Insights &amp; AI Resume Optimization
                    </h2>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Harness Google Gemini AI to rewrite bullet points using the STAR method and bridge keyword gaps truthfully.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleOptimize()}
                  disabled={optimizing}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>{optimizing ? "Generating..." : "Generate AI Insights"}</span>
                </button>
              </div>

              {/* Analysis Highlights Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Current ATS Match Alignment
                  </h3>
                  <div className="text-3xl font-extrabold text-indigo-600">
                    {analysisMetrics.atsScore}%
                  </div>
                  <p className="text-xs text-slate-500">
                    Evaluated for {targetRole}. {analysisMetrics.matchingSkills.length} matching skills detected.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Actionable Improvement Opportunities
                  </h3>
                  <div className="text-3xl font-extrabold text-purple-600">
                    {analysisMetrics.recommendations.length}
                  </div>
                  <p className="text-xs text-slate-500">
                    Recommendations available to elevate your interview invitation rate.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Section: Interview Prep */}
          {activeSection === "interview" && (
            <InterviewPrepSection
              targetRole={targetRole}
              matchedSkills={analysisMetrics.matchingSkills}
              missingSkills={analysisMetrics.missingSkills}
            />
          )}

          {/* Section: Settings */}
          {activeSection === "settings" && (
            <SettingsSection
              user={user}
              onLogout={onLogout}
              targetRole={targetRole}
              onRoleChange={setTargetRole}
            />
          )}
        </main>
      </div>

      {/* AI Optimization Modal */}
      <AiOptimizationModal
        isOpen={optimizationModalOpen}
        onClose={() => setOptimizationModalOpen(false)}
        data={optimizationData}
        loading={optimizing}
        onRetry={() => void handleOptimize()}
      />
    </div>
  );
}
