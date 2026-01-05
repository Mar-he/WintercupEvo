import React from "react";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { useTournament } from "../context/TournamentContext";
import { getStepPath } from "../services/workflow";
import { useAuth } from "../context/AuthContext";

const NavBar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { tournament } = useTournament();
  const { account, isAuthenticated, isLoading, signIn, signOut } = useAuth();
  return (
    <nav className="bg-linear-to-r from-[#111827]/90 via-[#102133]/90 to-[#0f2730]/90 backdrop-blur-lg border-b border-white/10 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo / Title */}
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold text-white tracking-tight">
              Arcadis Wintercup
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate({ to: "/" })}
              className={
                location.pathname === "/"
                  ? "px-4 py-2 rounded-lg font-semibold text-sm bg-white/20 text-white shadow-lg shadow-purple-500/20 border border-white/10"
                  : "px-4 py-2 rounded-lg font-semibold text-sm bg-white/10 hover:bg-white/20 text-white transition-all duration-200 border border-white/10"
              }
            >
              🏠 Tournaments
            </button>

            <div className="px-4 py-2 rounded-lg bg-white/10 border border-white/10 text-white text-sm flex items-center gap-2">
              <span className="text-indigo-100">Current:</span>
              <span className="font-semibold truncate max-w-50">
                {tournament?.name || "None selected"}
              </span>
              {tournament && (
                <button
                  onClick={() =>
                    navigate({
                      to: getStepPath(
                        tournament.isFinished ? "results" : "roll",
                        tournament
                      ),
                    })
                  }
                  className="ml-2 text-xs px-2 py-1 bg-white/20 rounded-md hover:bg-white/30 transition-colors"
                >
                  Open
                </button>
              )}
            </div>

            <button
              onClick={() => navigate({ to: "/setup" })}
              className="px-4 py-2 rounded-lg font-semibold text-sm bg-linear-to-r from-indigo-400 to-teal-400 hover:from-indigo-300 hover:to-teal-300 text-white transition-all duration-200 border border-white/10 shadow-lg shadow-indigo-400/25"
            >
              ➕ New Tournament
            </button>

            <div className="flex items-center gap-2">
              {isAuthenticated ? (
                <button
                  onClick={signOut}
                  className="px-3 py-2 rounded-lg font-semibold text-sm bg-white/10 hover:bg-white/20 text-white transition-all duration-200 border border-white/10"
                >
                  {account?.name || account?.username || "Sign out"}
                </button>
              ) : (
                <button
                  onClick={signIn}
                  disabled={isLoading}
                  className="px-3 py-2 rounded-lg font-semibold text-sm bg-white/10 hover:bg-white/20 disabled:opacity-60 text-white transition-all duration-200 border border-white/10"
                >
                  {isLoading ? "Loading..." : "Sign in"}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default NavBar;
