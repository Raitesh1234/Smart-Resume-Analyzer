import { useState, useEffect } from "react";
import { User, ShieldCheck, Database, LogOut, CheckCircle2, AlertCircle, RefreshCw } from "lucide-react";
import type { UserProfile } from "@/lib/api";

interface SettingsSectionProps {
  user: UserProfile;
  onLogout: () => void;
  targetRole: string;
  onRoleChange: (role: string) => void;
}

export function SettingsSection({
  user,
  onLogout,
  targetRole,
  onRoleChange,
}: SettingsSectionProps) {
  const [healthStatus, setHealthStatus] = useState<string>("Checking backend connection...");
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [checking, setChecking] = useState(false);

  async function checkHealth() {
    setChecking(true);
    try {
      const res = await fetch("http://127.0.0.1:8000/health");
      if (res.ok) {
        const data = await res.json();
        setHealthStatus(data.status || "Healthy (PostgreSQL & FastAPI Online)");
        setIsHealthy(true);
      } else {
        setHealthStatus(`Backend returned status ${res.status}`);
        setIsHealthy(false);
      }
    } catch {
      setHealthStatus("Backend is currently offline or unreachable on 127.0.0.1:8000");
      setIsHealthy(false);
    } finally {
      setChecking(false);
    }
  }

  useEffect(() => {
    void checkHealth();
  }, []);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">
          Application &amp; Account Settings
        </h2>
        <p className="text-xs text-slate-500 mt-1">
          Review your account profile, API connection status, and system preferences.
        </p>
      </div>

      {/* Account Info */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
          <User className="h-4 w-4 text-indigo-600" />
          <span>User Profile</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="text-slate-400 font-semibold uppercase text-[10px]">
              Full Name
            </span>
            <p className="font-semibold text-slate-800 text-sm">
              {user.full_name || "Not specified"}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-slate-400 font-semibold uppercase text-[10px]">
              Email Address
            </span>
            <p className="font-semibold text-slate-800 text-sm">
              {user.email}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-slate-400 font-semibold uppercase text-[10px]">
              User ID
            </span>
            <p className="font-mono text-slate-600 text-xs truncate">
              {user.id}
            </p>
          </div>

          <div className="space-y-1">
            <span className="text-slate-400 font-semibold uppercase text-[10px]">
              Security Tier
            </span>
            <p className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md text-xs w-fit">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>JWT Bearer Protected</span>
            </p>
          </div>
        </div>

        {/* Default Target Role */}
        <div className="pt-3 border-t border-slate-100 space-y-2">
          <span className="text-slate-400 font-semibold uppercase text-[10px]">
            Default Target Role Preference
          </span>
          <div className="flex flex-wrap gap-2">
            {["Web Developer", "Data Analyst", "AI Engineer", "Cloud Engineer"].map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => onRoleChange(r)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  targetRole === r
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* System & Backend Health */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
            <Database className="h-4 w-4 text-purple-600" />
            <span>FastAPI Backend Status</span>
          </h3>
          <button
            type="button"
            onClick={checkHealth}
            disabled={checking}
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
            <span>Check Health</span>
          </button>
        </div>

        <div className="flex items-center gap-3 rounded-xl border border-slate-200/80 bg-slate-50 p-4">
          {isHealthy === true ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          ) : isHealthy === false ? (
            <AlertCircle className="h-5 w-5 text-amber-500 shrink-0" />
          ) : (
            <RefreshCw className="h-5 w-5 text-slate-400 animate-spin shrink-0" />
          )}
          <div className="text-xs">
            <p className="font-semibold text-slate-800">
              {isHealthy ? "API Online & Ready" : "API Status Check"}
            </p>
            <p className="text-slate-500 mt-0.5">{healthStatus}</p>
          </div>
        </div>
      </div>

      {/* Sign Out Card */}
      <div className="rounded-2xl border border-red-100 bg-red-50/30 p-6 shadow-xs flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-red-900">Sign Out</h4>
          <p className="text-xs text-red-600 mt-0.5">
            End your current authenticated session and return to the login screen.
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-red-700 cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
