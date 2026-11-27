import {
  FileText,
  Home,
  Sparkles,
  Folder,
  TrendingUp,
  PlayCircle,
  Settings,
  Rocket,
  LogOut,
} from "lucide-react";

export type NavSection =
  | "dashboard"
  | "analyze"
  | "my-resumes"
  | "insights"
  | "interview"
  | "settings";

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onLogout: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof Home;
}> = [
  { id: "dashboard", label: "Dashboard", icon: Home },
  { id: "analyze", label: "Analyze Resume", icon: Sparkles },
  { id: "my-resumes", label: "My Resumes", icon: Folder },
  { id: "insights", label: "Career Insights", icon: TrendingUp },
  { id: "interview", label: "Interview Prep", icon: PlayCircle },
  { id: "settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelectSection,
  onLogout,
}: SidebarProps) {
  return (
    <aside className="w-64 shrink-0 border-r border-slate-200/80 bg-white min-h-screen flex flex-col justify-between p-5 select-none">
      <div className="space-y-7">
        {/* Brand Header */}
        <div className="flex items-center gap-3 px-1">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 text-white shadow-sm ring-2 ring-indigo-100">
            <div className="relative">
              <FileText className="h-5 w-5" />
              <Sparkles className="h-3 w-3 absolute -top-1 -right-1 text-amber-200" />
            </div>
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-slate-900 leading-tight">
              Smart AI
            </h1>
            <p className="text-xs font-medium text-slate-500 leading-tight">
              Resume Analyzer
            </p>
          </div>
        </div>

        {/* Navigation items */}
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 cursor-pointer ${
                  isActive
                    ? "bg-indigo-50 text-indigo-700 font-semibold shadow-2xs"
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? "text-indigo-600" : "text-slate-400"
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Promo & Sign Out */}
      <div className="space-y-4 pt-4">
        {/* Boost Your Career Card */}
        <div className="rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/70 via-purple-50/50 to-blue-50/70 p-4 text-center space-y-3 shadow-2xs">
          <div className="flex justify-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-xs text-indigo-600 ring-4 ring-indigo-50">
              <Rocket className="h-6 w-6 text-indigo-600 animate-pulse" />
            </div>
          </div>
          <div className="space-y-1">
            <h3 className="text-xs font-bold text-slate-900">
              Boost Your Career with AI
            </h3>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Get personalized insights and improve your resume instantly!
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectSection("insights")}
            className="w-full rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 cursor-pointer"
          >
            Upgrade Pro &rarr;
          </button>
        </div>

        {/* Sign Out Button */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-2xs transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5 text-slate-400" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
