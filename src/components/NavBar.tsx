import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useTournament } from "../context/TournamentContext";
import { getStepPath } from "../services/workflow";

const NavBar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { tournament } = useTournament();
  return (
    <nav className="bg-linear-to-r from-purple-900/90 via-indigo-900/90 to-blue-900/90 backdrop-blur-lg border-b border-white/10 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo / Title */}
          <div className="flex items-center gap-3">
            <span className="text-2xl">🏆</span>
            <span className="text-xl font-bold text-white tracking-tight">
              Wintercup
            </span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate("/")}
              className={
                location.pathname === "/"
                  ? "px-4 py-2 rounded-lg font-semibold text-sm bg-white/20 text-white shadow-lg shadow-purple-500/20 border border-white/10"
                  : "px-4 py-2 rounded-lg font-semibold text-sm bg-white/10 hover:bg-white/20 text-white transition-all duration-200 border border-white/10"
              }
            >
              🏠 Tournaments
            </button>

            <div className="px-4 py-2 rounded-lg bg-white/10 border border-white/10 text-white text-sm flex items-center gap-2">
              <span className="text-purple-200">Current:</span>
              <span className="font-semibold truncate max-w-50">
                {tournament?.name || "None selected"}
              </span>
              {tournament && (
                <button
                  onClick={() =>
                    navigate(
                      getStepPath(
                        tournament.isFinished ? "results" : "roll",
                        tournament
                      )
                    )
                  }
                  className="ml-2 text-xs px-2 py-1 bg-white/20 rounded-md hover:bg-white/30 transition-colors"
                >
                  Open
                </button>
              )}
            </div>

            <button
              onClick={() => navigate("/setup")}
              className="px-4 py-2 rounded-lg font-semibold text-sm bg-linear-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white transition-all duration-200 border border-white/10 shadow-lg shadow-purple-500/20"
            >
              ➕ New Tournament
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default NavBar;
