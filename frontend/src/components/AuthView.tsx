import { useState, type FormEvent } from "react";
import {
  Sparkles,
  FileCheck2,
  Lock,
  Mail,
  User,
  ArrowRight,
  ShieldCheck,
} from "lucide-react";
import {
  ApiError,
  fetchCurrentUser,
  loginUser,
  registerUser,
  type UserProfile,
} from "@/lib/api";

interface AuthViewProps {
  onAuthenticated: (user: UserProfile) => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    const cleanEmail = email.trim();
    if (!cleanEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address (for example, name@example.com).");
      return;
    }
    if (!password) {
      setErrorMessage("Please enter your password.");
      return;
    }
    setLoading(true);
    try {
      await loginUser(cleanEmail, password);
      const profile = await fetchCurrentUser();
      onAuthenticated(profile);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to sign in. Please check your email and password."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: FormEvent) {
    e.preventDefault();
    setErrorMessage(null);
    const cleanEmail = email.trim();
    if (!cleanEmail.includes("@")) {
      setErrorMessage("Please enter a valid email address (for example, name@example.com).");
      return;
    }
    if (password.length < 8) {
      setErrorMessage("Please choose a password with at least 8 characters.");
      return;
    }
    setLoading(true);
    try {
      await registerUser({
        email: cleanEmail,
        password,
        full_name: fullName.trim() || undefined,
      });
      await loginUser(cleanEmail, password);
      const profile = await fetchCurrentUser();
      onAuthenticated(profile);
    } catch (err) {
      setErrorMessage(
        err instanceof ApiError
          ? err.detail
          : "Unable to create account. That email may already be registered."
      );
    } finally {
      setLoading(false);
    }
  }

  const isLogin = mode === "login";

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-slate-50 via-white to-purple-50/40 text-slate-900 flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-[440px] space-y-6">
        <div className="text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-200/80 bg-purple-50 px-3.5 py-1 text-xs font-semibold text-purple-700 shadow-2xs">
            <Sparkles className="h-3.5 w-3.5 text-purple-600" />
            <span>AI-Powered Resume &amp; ATS Workspace</span>
          </div>

          <div className="flex items-center justify-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-purple-600 text-white shadow-sm">
              <FileCheck2 className="h-5 w-5" />
            </div>
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-slate-900">
              Smart Resume Analyzer
            </h1>
          </div>

          <p className="text-sm leading-relaxed text-slate-600 max-w-sm mx-auto">
            Upload PDF or DOCX resumes, benchmark ATS readiness, and tailor every application with clarity.
          </p>
        </div>

        <div className="w-full rounded-2xl border border-slate-200/90 bg-white p-6 sm:p-7 shadow-lg shadow-slate-200/50 space-y-6">
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1.5 border border-slate-200/70"
          >
            <button
              type="button"
              role="tab"
              aria-selected={isLogin}
              onClick={() => {
                setErrorMessage(null);
                setMode("login");
              }}
              className={`w-full rounded-lg py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                isLogin
                  ? "bg-white text-blue-700 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={!isLogin}
              onClick={() => {
                setErrorMessage(null);
                setMode("register");
              }}
              className={`w-full rounded-lg py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                !isLogin
                  ? "bg-white text-purple-700 shadow-xs ring-1 ring-slate-200/80"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              Create Account
            </button>
          </div>

          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-slate-900">
              {isLogin ? "Welcome back" : "Create your free account"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              {isLogin
                ? "Enter your credentials to access your resumes and ATS reports."
                : "Start analyzing resumes against target roles in seconds."}
            </p>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50/90 px-4 py-3 text-xs sm:text-sm font-medium text-red-700 leading-snug"
            >
              {errorMessage}
            </div>
          )}

          <form
            onSubmit={isLogin ? handleLogin : handleRegister}
            className="space-y-4"
            noValidate
          >
            {!isLogin && (
              <div className="space-y-1.5">
                <label
                  htmlFor="auth-fullname"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Full Name <span className="normal-case font-normal text-slate-400">(optional)</span>
                </label>
                <div className="relative flex items-center">
                  <User className="h-4 w-4 text-slate-400 pointer-events-none absolute left-3.5" />
                  <input
                    id="auth-fullname"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Raitesh Suryavanshi"
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:border-purple-600 focus:outline-none focus:ring-3 focus:ring-purple-600/15"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="auth-email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Email Address
              </label>
              <div className="relative flex items-center">
                <Mail className="h-4 w-4 text-slate-400 pointer-events-none absolute left-3.5" />
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={`w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-3 ${
                    isLogin
                      ? "focus:border-blue-600 focus:ring-blue-600/15"
                      : "focus:border-purple-600 focus:ring-purple-600/15"
                  }`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
                >
                  Password
                </label>
                {!isLogin && (
                  <span className="text-[11px] text-slate-400">Min. 8 characters</span>
                )}
              </div>
              <div className="relative flex items-center">
                <Lock className="h-4 w-4 text-slate-400 pointer-events-none absolute left-3.5" />
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={isLogin ? "current-password" : "new-password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className={`w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors focus:outline-none focus:ring-3 ${
                    isLogin
                      ? "focus:border-blue-600 focus:ring-blue-600/15"
                      : "focus:border-purple-600 focus:ring-purple-600/15"
                  }`}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`mt-2 w-full inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-sm transition-all cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed ${
                isLogin
                  ? "bg-blue-600 hover:bg-blue-700 focus:ring-3 focus:ring-blue-600/25"
                  : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 focus:ring-3 focus:ring-purple-600/25"
              }`}
            >
              <span>
                {loading
                  ? isLogin
                    ? "Signing in..."
                    : "Creating account..."
                  : isLogin
                    ? "Sign In to Dashboard"
                    : "Create Account & Continue"}
              </span>
              {!loading && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-center gap-1.5 text-xs text-slate-500">
            <ShieldCheck className="h-4 w-4 text-purple-600 shrink-0" />
            <span>Authenticated sessions connect directly to your FastAPI backend</span>
          </div>
        </div>
      </div>
    </div>
  );
}
