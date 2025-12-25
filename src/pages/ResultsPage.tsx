import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useTournament } from "../context/TournamentContext";
import { Team } from "../models/types";
import { getStepPath } from "../services/workflow";

type ViewMode = "card" | "table" | "bracket";

const ResultsPage: React.FC = () => {
  const navigate = useNavigate();
  const { tournamentId } = useParams({ strict: false });
  const { tournament, groups, teams, matches, finishTournament, sport } =
    useTournament();

  const [viewMode, setViewMode] = useState<ViewMode>("card");

  useEffect(() => {
    if (!tournament) {
      navigate({ to: "/" });
      return;
    }

    if (tournamentId && Number(tournamentId) !== tournament.id) {
      navigate({ to: getStepPath("results", tournament), replace: true });
    }
  }, [tournament, navigate, tournamentId]);

  const getTeamById = (id: number): Team | undefined => {
    return teams.find((t) => t.id === id);
  };

  const getMatchesForGroup = (groupId: number) => {
    return matches.filter((m) => m.groupId === groupId);
  };

  const getGroupTeams = (groupId: number) => {
    return teams.filter((t) => t.groupId === groupId);
  };

  if (!tournament) return null;

  const groupColors = [
    {
      bg: "from-indigo-400 to-sky-400",
      light: "bg-indigo-50",
      border: "border-indigo-100",
      text: "text-indigo-700",
    },
    {
      bg: "from-teal-400 to-cyan-400",
      light: "bg-teal-50",
      border: "border-teal-100",
      text: "text-teal-700",
    },
    {
      bg: "from-amber-300 to-yellow-400",
      light: "bg-amber-50",
      border: "border-amber-100",
      text: "text-amber-700",
    },
    {
      bg: "from-slate-400 to-slate-500",
      light: "bg-slate-50",
      border: "border-slate-100",
      text: "text-slate-700",
    },
    {
      bg: "from-purple-300 to-indigo-400",
      light: "bg-purple-50",
      border: "border-purple-100",
      text: "text-purple-700",
    },
    {
      bg: "from-rose-300 to-pink-400",
      light: "bg-rose-50",
      border: "border-rose-100",
      text: "text-rose-700",
    },
    {
      bg: "from-blue-300 to-indigo-400",
      light: "bg-blue-50",
      border: "border-blue-100",
      text: "text-blue-700",
    },
    {
      bg: "from-emerald-300 to-teal-400",
      light: "bg-emerald-50",
      border: "border-emerald-100",
      text: "text-emerald-700",
    },
  ];

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-4xl md:text-5xl font-black text-white">
                Tournament Details
              </h1>
              {tournament.isFinished && (
                <span className="text-sm bg-green-500/20 text-green-300 px-3 py-1 rounded-full border border-green-400/30">
                  ✓ Finished
                </span>
              )}
            </div>
            <p className="text-indigo-100 text-lg">{tournament.name}</p>
          </div>
          <div className="flex gap-3">
            {!tournament.isFinished && (
              <button
                onClick={async () => {
                  if (
                    window.confirm(
                      "Are you sure you want to finish this tournament? This action cannot be undone."
                    )
                  ) {
                    await finishTournament();
                  }
                }}
                className="px-6 py-3 rounded-xl bg-linear-to-r from-indigo-400 to-teal-400 hover:from-indigo-300 hover:to-teal-300 text-white transition-all duration-200"
              >
                ✓ Finish Tournament
              </button>
            )}
            <button
              onClick={() => navigate({ to: "/" })}
              className="px-6 py-3 bg-linear-to-r from-teal-400 to-cyan-400 hover:from-teal-300 hover:to-cyan-300 text-white rounded-xl font-semibold transition-all hover:scale-105"
            >
              + New Tournament
            </button>
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
            <div className="text-3xl font-black text-white">{sport}</div>
            <div className="text-indigo-200 text-sm">Sport</div>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
            <div className="text-3xl font-black text-white">
              {groups.length}
            </div>
            <div className="text-indigo-200 text-sm">Groups</div>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
            <div className="text-3xl font-black text-white">{teams.length}</div>
            <div className="text-indigo-200 text-sm">Teams</div>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
            <div className="text-3xl font-black text-white">
              {matches.length}
            </div>
            <div className="text-indigo-200 text-sm">Total Matches</div>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
            <div className="text-3xl font-black text-white">
              {Math.ceil(teams.length / groups.length)}
            </div>
            <div className="text-indigo-200 text-sm">Avg Teams/Group</div>
          </div>
        </div>

        {/* View Mode Selector */}
        <div className="mb-8 flex justify-center gap-2 bg-white/10 backdrop-blur-lg p-2 rounded-xl w-fit mx-auto border border-white/20">
          <button
            onClick={() => setViewMode("card")}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              viewMode === "card"
                ? "bg-gradient-to-r from-primary to-secondary text-white shadow-lg"
                : "text-white/70 hover:text-white hover:bg-white/10"
            }`}
          >
            📋 Cards
          </button>
          <button
            onClick={() => setViewMode("table")}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              viewMode === "table"
                ? "bg-gradient-to-r from-primary to-secondary text-white shadow-lg"
                : "text-white/70 hover:text-white hover:bg-white/10"
            }`}
          >
            📊 Table
          </button>
          <button
            onClick={() => setViewMode("bracket")}
            className={`px-6 py-3 rounded-lg font-semibold transition-all ${
              viewMode === "bracket"
                ? "bg-gradient-to-r from-primary to-secondary text-white shadow-lg"
                : "text-white/70 hover:text-white hover:bg-white/10"
            }`}
          >
            🎯 Bracket
          </button>
        </div>

        {/* Card View */}
        {viewMode === "card" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {groups.map((group, groupIndex) => {
              const groupMatches = getMatchesForGroup(group.id);
              const groupTeams = getGroupTeams(group.id);
              const colors = groupColors[groupIndex % groupColors.length];

              return (
                <div
                  key={group.id}
                  className="bg-white rounded-2xl shadow-xl overflow-hidden"
                >
                  {/* Group Header */}
                  <div className={`bg-gradient-to-r ${colors.bg} px-6 py-4`}>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                      <span className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                        {String.fromCharCode(65 + groupIndex)}
                      </span>
                      {group.name}
                      <span className="ml-auto text-sm bg-white/20 px-3 py-1 rounded-full">
                        {groupTeams.length} teams
                      </span>
                    </h2>
                  </div>

                  <div className="p-6">
                    {/* Teams */}
                    <div className="mb-6">
                      <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <span>👥</span> Teams
                      </h3>
                      <div className="grid grid-cols-2 gap-2">
                        {groupTeams.map((team, idx) => (
                          <div
                            key={team.id}
                            className={`px-4 py-2 ${colors.light} ${colors.border} border rounded-lg flex items-center gap-2`}
                          >
                            <span className="text-gray-400 text-sm">
                              {idx + 1}.
                            </span>
                            <span className={`font-medium ${colors.text}`}>
                              {team.name}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Matches */}
                    <div>
                      <h3 className="font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <span>⚔️</span> Matches ({groupMatches.length})
                      </h3>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {groupMatches.map((match, idx) => {
                          const team1 = getTeamById(match.team1Id);
                          const team2 = getTeamById(match.team2Id);
                          return (
                            <div
                              key={match.id}
                              className="px-4 py-3 bg-gray-50 rounded-lg border border-gray-100 hover:bg-gray-100 transition-colors"
                            >
                              <div className="flex items-center gap-3">
                                <span className="text-xs font-bold text-gray-400 w-6">
                                  #{idx + 1}
                                </span>
                                <span className="font-medium text-gray-700 flex-1 text-right">
                                  {team1?.name}
                                </span>
                                <span
                                  className={`${colors.text} font-bold px-3`}
                                >
                                  vs
                                </span>
                                <span className="font-medium text-gray-700 flex-1">
                                  {team2?.name}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                        {groupMatches.length === 0 && (
                          <div className="text-gray-400 italic text-center py-4">
                            No matches (need at least 2 teams)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Table View */}
        {viewMode === "table" && (
          <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
            {groups.map((group, groupIndex) => {
              const groupMatches = getMatchesForGroup(group.id);
              const groupTeams = getGroupTeams(group.id);
              const colors = groupColors[groupIndex % groupColors.length];

              return (
                <div
                  key={group.id}
                  className="border-b-4 border-gray-100 last:border-b-0"
                >
                  <div
                    className={`bg-gradient-to-r ${colors.bg} text-white px-6 py-4`}
                  >
                    <h2 className="text-xl font-bold flex items-center gap-3">
                      <span className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-sm">
                        {String.fromCharCode(65 + groupIndex)}
                      </span>
                      {group.name}
                    </h2>
                  </div>

                  <div className="p-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Teams Table */}
                      <div>
                        <h3 className="font-semibold text-gray-700 mb-3">
                          👥 Teams
                        </h3>
                        <table className="w-full">
                          <thead>
                            <tr className="bg-gray-50">
                              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                #
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Team Name
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {groupTeams.map((team, idx) => (
                              <tr
                                key={team.id}
                                className="hover:bg-gray-50 transition-colors"
                              >
                                <td className="px-4 py-3 text-gray-400">
                                  {idx + 1}
                                </td>
                                <td
                                  className={`px-4 py-3 font-medium ${colors.text}`}
                                >
                                  {team.name}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {/* Matches Table */}
                      <div>
                        <h3 className="font-semibold text-gray-700 mb-3">
                          ⚔️ Matches
                        </h3>
                        <table className="w-full">
                          <thead>
                            <tr className="bg-gray-50">
                              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Match
                              </th>
                              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Team 1
                              </th>
                              <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wider"></th>
                              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                Team 2
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {groupMatches.map((match, idx) => {
                              const team1 = getTeamById(match.team1Id);
                              const team2 = getTeamById(match.team2Id);
                              return (
                                <tr
                                  key={match.id}
                                  className="hover:bg-gray-50 transition-colors"
                                >
                                  <td className="px-4 py-3 text-gray-400">
                                    #{idx + 1}
                                  </td>
                                  <td className="px-4 py-3 font-medium text-gray-700">
                                    {team1?.name}
                                  </td>
                                  <td
                                    className={`px-4 py-3 text-center ${colors.text} font-bold`}
                                  >
                                    vs
                                  </td>
                                  <td className="px-4 py-3 font-medium text-gray-700">
                                    {team2?.name}
                                  </td>
                                </tr>
                              );
                            })}
                            {groupMatches.length === 0 && (
                              <tr>
                                <td
                                  colSpan={4}
                                  className="px-4 py-6 text-gray-400 italic text-center"
                                >
                                  No matches available
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bracket View */}
        {viewMode === "bracket" && (
          <div className="space-y-8">
            {groups.map((group, groupIndex) => {
              const groupMatches = getMatchesForGroup(group.id);
              const groupTeams = getGroupTeams(group.id);
              const colors = groupColors[groupIndex % groupColors.length];

              return (
                <div
                  key={group.id}
                  className="bg-white rounded-2xl shadow-xl overflow-hidden"
                >
                  {/* Header */}
                  <div className={`bg-gradient-to-r ${colors.bg} px-6 py-4`}>
                    <h2 className="text-2xl font-bold text-white flex items-center gap-3">
                      <span className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                        {String.fromCharCode(65 + groupIndex)}
                      </span>
                      {group.name}
                    </h2>
                  </div>

                  <div className="p-6">
                    {/* Teams Row */}
                    <div className="mb-8">
                      <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                        <span>👥</span> Participating Teams
                      </h3>
                      <div className="flex flex-wrap gap-3">
                        {groupTeams.map((team, idx) => (
                          <div
                            key={team.id}
                            className={`px-5 py-3 bg-gradient-to-r ${colors.bg} text-white rounded-xl font-medium shadow-lg flex items-center gap-2`}
                          >
                            <span className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center text-xs">
                              {idx + 1}
                            </span>
                            {team.name}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Bracket-style Matches */}
                    <div>
                      <h3 className="font-semibold text-gray-700 mb-4 flex items-center gap-2">
                        <span>⚔️</span> Round Robin Schedule
                      </h3>
                      <div className="space-y-4">
                        {groupMatches.map((match, idx) => {
                          const team1 = getTeamById(match.team1Id);
                          const team2 = getTeamById(match.team2Id);
                          return (
                            <div
                              key={match.id}
                              className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-all"
                            >
                              <div className="flex items-center justify-center w-12 h-12 bg-gray-200 rounded-full font-bold text-gray-500">
                                {idx + 1}
                              </div>
                              <div className="flex-1 flex items-center gap-4">
                                <div
                                  className={`flex-1 px-5 py-4 bg-gradient-to-r ${colors.bg} text-white rounded-xl text-center font-semibold shadow-md`}
                                >
                                  {team1?.name}
                                </div>
                                <div className="flex flex-col items-center">
                                  <div className="text-2xl font-black text-gray-300">
                                    VS
                                  </div>
                                </div>
                                <div className="flex-1 px-5 py-4 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-xl text-center font-semibold shadow-md">
                                  {team2?.name}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                        {groupMatches.length === 0 && (
                          <div className="text-gray-400 italic text-center py-12 bg-gray-50 rounded-xl">
                            <div className="text-4xl mb-2">🏟️</div>
                            No matches to display (need at least 2 teams)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Print/Export Hint */}
        <div className="mt-8 text-center text-indigo-300 text-sm">
          💡 Tip: Use Ctrl+P to print this page or save as PDF
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
