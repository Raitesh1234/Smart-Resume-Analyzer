import { useCallback, useEffect, useState } from "react";
import { AuthView } from "@/components/AuthView";
import { DashboardView } from "@/components/DashboardView";
import {
  clearStoredToken,
  fetchCurrentUser,
  getStoredToken,
  type UserProfile,
} from "@/lib/api";

export function App() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [checkingSession, setCheckingSession] = useState(true);

  const restoreSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setCheckingSession(false);
      return;
    }
    try {
      const profile = await fetchCurrentUser();
      setUser(profile);
    } catch {
      clearStoredToken();
      setUser(null);
    } finally {
      setCheckingSession(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  function handleLogout() {
    clearStoredToken();
    setUser(null);
  }

  if (checkingSession) {
    return (
      <div className="min-h-screen bg-slate-50 text-slate-700 flex items-center justify-center">
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-medium shadow-xs">
          Loading Smart Resume Analyzer...
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthView onAuthenticated={(profile) => setUser(profile)} />;
  }

  return <DashboardView user={user} onLogout={handleLogout} />;
}

export default App;
