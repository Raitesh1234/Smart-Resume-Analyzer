import {
  Zap,
  Upload,
  Sparkles,
  Briefcase,
  HelpCircle,
} from "lucide-react";

interface QuickActionsCardProps {
  onUploadClick: () => void;
  onGetAiSuggestions: () => void;
  onExploreCareerPaths: () => void;
  onPracticeInterview: () => void;
}

export function QuickActionsCard({
  onUploadClick,
  onGetAiSuggestions,
  onExploreCareerPaths,
  onPracticeInterview,
}: QuickActionsCardProps) {
  const actions = [
    {
      id: "upload",
      title: "Upload Resume",
      icon: Upload,
      bg: "bg-indigo-50 text-indigo-600 hover:bg-indigo-100/80",
      action: onUploadClick,
    },
    {
      id: "ai-suggestions",
      title: "Get AI Suggestions",
      icon: Sparkles,
      bg: "bg-purple-50 text-purple-600 hover:bg-purple-100/80",
      action: onGetAiSuggestions,
    },
    {
      id: "career-paths",
      title: "Explore Career Paths",
      icon: Briefcase,
      bg: "bg-blue-50 text-blue-600 hover:bg-blue-100/80",
      action: onExploreCareerPaths,
    },
    {
      id: "interview",
      title: "Practice Interview Q&A",
      icon: HelpCircle,
      bg: "bg-violet-50 text-violet-600 hover:bg-violet-100/80",
      action: onPracticeInterview,
    },
  ];

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center gap-2 pb-3.5 border-b border-slate-100">
        <Zap className="h-4 w-4 text-indigo-600 fill-indigo-100" />
        <h3 className="text-base font-bold text-slate-900 tracking-tight">
          Quick Actions
        </h3>
      </div>

      {/* 4 Action Tiles Grid */}
      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {actions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={act.action}
              className={`flex flex-col items-center justify-center text-center p-3 sm:p-4 rounded-xl border border-slate-200/60 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer ${act.bg}`}
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white shadow-2xs mb-2">
                <Icon className="h-4 w-4" />
              </div>
              <span className="text-xs font-semibold text-slate-800 leading-snug">
                {act.title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
