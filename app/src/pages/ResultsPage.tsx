import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate, useParams } from "@tanstack/react-router";
import { useTournament } from "../context/TournamentContext";
import { Match, MatchPeriod, Team } from "../models/types";
import { getStepPath } from "../services/workflow";
import { computeGroupStandings, TeamStanding } from "../services/standings";

const ResultsPage: React.FC = () => {
  const navigate = useNavigate();
  const { tournamentId } = useParams({ strict: false });
  const {
    tournament,
    groups,
    teams,
    matches,
    finishTournament,
    sport,
    updateMatchScore,
    startFinalRound,
  } = useTournament();

  const [editBuffer, setEditBuffer] = useState<Record<number, MatchPeriod[]>>(
    {}
  );
  const [savingMatchId, setSavingMatchId] = useState<number | null>(null);
  const [startingFinalRound, setStartingFinalRound] = useState(false);

  useEffect(() => {
    if (!tournament) {
      navigate({ to: "/" });
      return;
    }

    if (tournamentId && Number(tournamentId) !== tournament.id) {
      navigate({ to: getStepPath("results", tournament), replace: true });
    }
  }, [tournament, navigate, tournamentId]);

  const getTeamById = useCallback(
    (id: number): Team | undefined => teams.find((t) => t.id === id),
    [teams]
  );

  const getMatchesForGroup = (groupId: number) =>
    matches.filter((m) => m.groupId === groupId && m.stage === "group");

  const groupRankMap = useMemo(() => {
    const rankMap: Record<number, number> = {};
    groups.forEach((group) => {
      const standings = computeGroupStandings(
        group,
        teams,
        getMatchesForGroup(group.id)
      );
      standings.forEach((row, idx) => {
        rankMap[row.teamId] = idx + 1;
      });
    });
    return rankMap;
  }, [groups, teams, matches]);

  const getGroupRank = (teamId: number) => groupRankMap[teamId] ?? null;

  const getGroupStandings = (groupId: number) => {
    const group = groups.find((g) => g.id === groupId);
    if (!group) return [] as TeamStanding[];
    return computeGroupStandings(group, teams, getMatchesForGroup(groupId));
  };

  const getEditablePeriods = (match: Match): MatchPeriod[] =>
    editBuffer[match.id]?.map((p) => ({ ...p })) ||
    match.details.periods.map((p) => ({ ...p }));

  const handleScoreChange = (
    match: Match,
    periodIndex: number,
    field: "team1Score" | "team2Score",
    value: string
  ) => {
    const numericValue = value === "" ? null : Math.max(0, Number(value));
    setEditBuffer((prev) => {
      const next = { ...prev };
      const periods = getEditablePeriods(match);
      const target = periods[periodIndex];
      periods[periodIndex] = {
        ...target,
        [field]: numericValue,
      } as MatchPeriod;
      next[match.id] = periods;
      return next;
    });
  };

  const handleSave = async (match: Match) => {
    const periods = getEditablePeriods(match);
    setSavingMatchId(match.id);
    await updateMatchScore(match.id, periods);
    setSavingMatchId(null);
  };

  if (!tournament) return null;

  const sportLabel = sport ?? "";
  const isVolleyball = sportLabel === "Volleyball";
  const hasFinalRound = matches.some((m) => m.stage !== "group");
  const groupStageMatches = matches.filter((m) => m.stage === "group");
  const allGroupMatchesCompleted =
    groupStageMatches.length > 0 &&
    groupStageMatches.every((m) => m.status === "completed");

  const knockoutMatches = matches
    .filter((m) => m.stage !== "group")
    .sort((a, b) => {
      const order = ["placement", "semi", "third_place", "final"];
      return order.indexOf(a.stage) - order.indexOf(b.stage);
    });

  const ordinal = (place: number) => {
    const mod10 = place % 10;
    const mod100 = place % 100;
    if (mod10 === 1 && mod100 !== 11) return `${place}st`;
    if (mod10 === 2 && mod100 !== 12) return `${place}nd`;
    if (mod10 === 3 && mod100 !== 13) return `${place}rd`;
    return `${place}th`;
  };

  const getPlacementBounds = (match: Match) => {
    const rank = getGroupRank(match.team1Id) ?? getGroupRank(match.team2Id);
    if (!rank || rank < 3) return null;
    const lower = rank * 2 - 1;
    const upper = rank * 2;
    return { rank, lower, upper };
  };

  const getStageLabel = (match: Match) => {
    if (match.stage === "final") return "Final";
    if (match.stage === "third_place") return "Match for 3rd place";
    if (match.stage === "semi") return "Semi-final";
    if (match.stage === "placement") {
      const bounds = getPlacementBounds(match);
      if (bounds) return `Match for ${ordinal(bounds.lower)} place`;
      return "Placement match";
    }
    return "Group match";
  };

  const placements = useMemo(() => {
    const entries: { place: number; teamId: number; label: string }[] = [];

    const addEntry = (place: number, teamId: number | null, label: string) => {
      if (!teamId) return;
      entries.push({ place, teamId, label });
    };

    const findLoser = (match: Match) => {
      const winner = match.details.summary.winnerTeamId;
      if (!winner) return null;
      return winner === match.team1Id ? match.team2Id : match.team1Id;
    };

    knockoutMatches
      .filter((m) => m.status === "completed")
      .forEach((match) => {
        const winner = match.details.summary.winnerTeamId;
        const loser = findLoser(match);

        if (match.stage === "final") {
          addEntry(1, winner, "Champion (Final)");
          addEntry(2, loser, "Runner-up (Final)");
        } else if (match.stage === "third_place") {
          addEntry(3, winner, "3rd place (Bronze)");
          addEntry(4, loser, "4th place (Bronze)");
        } else if (match.stage === "placement") {
          const bounds = getPlacementBounds(match);
          if (bounds) {
            addEntry(bounds.lower, winner, `${ordinal(bounds.lower)} place`);
            addEntry(bounds.upper, loser, `${ordinal(bounds.upper)} place`);
          }
        }
      });

    return entries
      .sort((a, b) => b.place - a.place) // last to first
      .map((entry) => ({
        ...entry,
        teamName: getTeamById(entry.teamId)?.name ?? "",
      }));
  }, [knockoutMatches, getTeamById]);

  const handleStartFinalRound = async () => {
    try {
      setStartingFinalRound(true);
      await startFinalRound();
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not start the final round. Please try again.";
      window.alert(message);
    } finally {
      setStartingFinalRound(false);
    }
  };

  const renderStandingsTable = (groupId: number) => {
    const standings = getGroupStandings(groupId);
    const isFootball = sportLabel === "Football";

    return (
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50">
            <th className="px-3 py-2 text-left">#</th>
            <th className="px-3 py-2 text-left">Team</th>
            <th className="px-3 py-2 text-center">P</th>
            <th className="px-3 py-2 text-center">W</th>
            <th className="px-3 py-2 text-center">D</th>
            <th className="px-3 py-2 text-center">L</th>
            {isFootball ? (
              <>
                <th className="px-3 py-2 text-center">GF</th>
                <th className="px-3 py-2 text-center">GA</th>
                <th className="px-3 py-2 text-center">GD</th>
              </>
            ) : (
              <>
                <th className="px-3 py-2 text-center">Sets</th>
                <th className="px-3 py-2 text-center">Balls</th>
              </>
            )}
            <th className="px-3 py-2 text-center">Pts</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {standings.map((row, idx) => (
            <tr key={row.teamId} className="hover:bg-gray-50">
              <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
              <td className="px-3 py-2 font-semibold text-gray-700">
                {row.teamName}
              </td>
              <td className="px-3 py-2 text-center">{row.played}</td>
              <td className="px-3 py-2 text-center">{row.wins}</td>
              <td className="px-3 py-2 text-center">{row.draws}</td>
              <td className="px-3 py-2 text-center">{row.losses}</td>
              {isFootball ? (
                <>
                  <td className="px-3 py-2 text-center">{row.goalsFor ?? 0}</td>
                  <td className="px-3 py-2 text-center">
                    {row.goalsAgainst ?? 0}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {row.goalDifference ?? 0}
                  </td>
                </>
              ) : (
                <>
                  <td className="px-3 py-2 text-center">
                    {row.setsWon ?? 0} - {row.setsLost ?? 0}
                  </td>
                  <td className="px-3 py-2 text-center">
                    {row.ballsFor ?? 0} - {row.ballsAgainst ?? 0}
                  </td>
                </>
              )}
              <td className="px-3 py-2 text-center font-bold text-gray-800">
                {row.points}
              </td>
            </tr>
          ))}
          {standings.length === 0 && (
            <tr>
              <td
                colSpan={isFootball ? 10 : 9}
                className="px-3 py-4 text-center text-gray-400 italic"
              >
                No completed matches yet
              </td>
            </tr>
          )}
        </tbody>
      </table>
    );
  };

  const renderMatchCard = (match: Match, index: number) => {
    const team1 = getTeamById(match.team1Id);
    const team2 = getTeamById(match.team2Id);
    const periods = getEditablePeriods(match);
    const summary = match.details.summary;
    const isFootball = match.sport === "Football";
    const stageLabel = getStageLabel(match);

    const totalLabel = isFootball
      ? `${summary.totals.team1} - ${summary.totals.team2} goals`
      : `${summary.setsWon?.team1 ?? 0} - ${summary.setsWon?.team2 ?? 0} sets`;

    const pointsLabel = isFootball
      ? `${summary.pointsAwarded.team1}/${summary.pointsAwarded.team2} pts (win=3, draw=1)`
      : `${summary.pointsAwarded.team1}/${summary.pointsAwarded.team2} pts (per set win)`;

    return (
      <div
        key={match.id}
        className="bg-gray-50 rounded-xl border border-gray-200 p-4 shadow-sm"
      >
        <div className="flex items-center gap-3 mb-3 flex-wrap">
          <span className="text-xs font-bold text-gray-400 w-6">
            #{index + 1}
          </span>
          <div className="flex-1 font-semibold text-gray-800 text-right">
            {team1?.name}
          </div>
          <span className="text-gray-500 font-bold px-3">vs</span>
          <div className="flex-1 font-semibold text-gray-800">
            {team2?.name}
          </div>
          <div className="flex items-center gap-2">
            <span
              className={`text-xs px-2 py-1 rounded-full border ${
                match.status === "completed"
                  ? "bg-green-50 text-green-700 border-green-200"
                  : match.status === "in_progress"
                    ? "bg-amber-50 text-amber-700 border-amber-200"
                    : "bg-gray-50 text-gray-500 border-gray-200"
              }`}
            >
              {match.status.replace("_", " ")}
            </span>
            {match.stage !== "group" && (
              <span className="text-xs px-2 py-1 rounded-full border bg-indigo-50 text-indigo-700 border-indigo-200">
                {stageLabel}
              </span>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="space-y-2">
            {periods.map((period, idx) => (
              <div
                key={period.index}
                className="flex items-center gap-3 bg-white rounded-lg border border-gray-200 px-3 py-2"
              >
                <span className="text-xs text-gray-500 w-20 uppercase">
                  {period.label}
                </span>
                <input
                  type="number"
                  min="0"
                  value={period.team1Score ?? ""}
                  onChange={(e) =>
                    handleScoreChange(match, idx, "team1Score", e.target.value)
                  }
                  className="w-16 px-2 py-1 border border-gray-200 rounded"
                  placeholder="T1"
                />
                <span className="text-gray-400">-</span>
                <input
                  type="number"
                  min="0"
                  value={period.team2Score ?? ""}
                  onChange={(e) =>
                    handleScoreChange(match, idx, "team2Score", e.target.value)
                  }
                  className="w-16 px-2 py-1 border border-gray-200 rounded"
                  placeholder="T2"
                />
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2 justify-between">
            <div className="bg-white border border-gray-200 rounded-lg p-3 text-sm text-gray-700">
              <div className="font-bold text-gray-900">Summary</div>
              <div className="flex justify-between mt-1">
                <span>Totals</span>
                <span className="font-semibold">{totalLabel}</span>
              </div>
              <div className="flex justify-between mt-1">
                <span>Points</span>
                <span className="font-semibold">{pointsLabel}</span>
              </div>
              {!isFootball && (
                <div className="flex justify-between mt-1 text-xs text-gray-600">
                  <span>Balls</span>
                  <span>
                    {summary.balls?.team1 ?? 0} / {summary.balls?.team2 ?? 0}
                  </span>
                </div>
              )}
              {summary.isDraw && (
                <div className="mt-2 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1 rounded">
                  Draw according to current inputs
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => handleSave(match)}
                disabled={savingMatchId === match.id}
                className={`flex-1 px-4 py-2 rounded-lg text-white font-semibold bg-linear-to-r from-indigo-400 to-teal-400 hover:from-indigo-300 hover:to-teal-300 transition-all duration-200 ${
                  savingMatchId === match.id
                    ? "bg-gray-400 cursor-not-allowed"
                    : "bg-primary hover:bg-primary/90"
                }`}
              >
                {savingMatchId === match.id ? "Saving..." : "Save scores"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-8">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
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

        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
            <div className="text-3xl font-black text-white">{sportLabel}</div>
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
            <div className="text-indigo-200 text-sm">
              {isVolleyball ? "Matches (not scheduled)" : "Total Matches"}
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-lg rounded-xl p-4 border border-white/20">
            <div className="text-3xl font-black text-white">
              {Math.ceil(teams.length / Math.max(groups.length, 1))}
            </div>
            <div className="text-indigo-200 text-sm">Avg Teams/Group</div>
          </div>
        </div>

        <div className="space-y-6">
          {!isVolleyball &&
            sportLabel === "Football" &&
            (hasFinalRound || allGroupMatchesCompleted) && (
              <div className="bg-white rounded-2xl shadow-xl overflow-hidden">
                <div className="bg-linear-to-r from-amber-400 to-rose-400 px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-white">
                    <span className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center font-bold text-lg">
                      🏆
                    </span>
                    <div>
                      <div className="text-2xl font-bold">Final Round</div>
                      <div className="text-sm text-white/80">
                        Semifinals, placements, bronze match, final
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  {!hasFinalRound ? (
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                      <p className="text-gray-700 text-sm">
                        Complete and save every group match first, then start
                        the final round to seed semifinals and placement games.
                      </p>
                      <button
                        onClick={handleStartFinalRound}
                        disabled={
                          !allGroupMatchesCompleted || startingFinalRound
                        }
                        className={`px-6 py-3 rounded-xl font-semibold text-white transition-all duration-200 ${
                          !allGroupMatchesCompleted || startingFinalRound
                            ? "bg-gray-400 cursor-not-allowed"
                            : "bg-linear-to-r from-indigo-500 to-cyan-500 hover:from-indigo-400 hover:to-cyan-400"
                        }`}
                      >
                        {startingFinalRound
                          ? "Starting..."
                          : "Start final round"}
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="lg:col-span-2 space-y-3">
                          <div className="flex items-center gap-2 text-gray-700 font-semibold">
                            <span>⚡</span> Final round matches
                          </div>
                          <div className="grid grid-cols-1 gap-3">
                            {knockoutMatches.map((match, matchIdx) =>
                              renderMatchCard(match, matchIdx)
                            )}
                          </div>
                          {knockoutMatches.length === 0 && (
                            <div className="text-gray-400 italic bg-gray-50 border border-dashed border-gray-200 rounded-lg p-4 text-center">
                              Final round matches will appear here after
                              semifinals are created.
                            </div>
                          )}
                        </div>

                        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 shadow-sm flex flex-col gap-3">
                          <div className="flex items-center gap-2 text-gray-700 font-semibold">
                            <span>📊</span> Placements (latest decided first)
                          </div>
                          {placements.length === 0 ? (
                            <div className="text-gray-400 text-sm italic">
                              Placements will update as matches finish.
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {placements.map((entry) => (
                                <div
                                  key={`${entry.place}-${entry.teamId}`}
                                  className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-3 py-2"
                                >
                                  <div className="text-xs font-semibold text-gray-500 uppercase">
                                    {entry.label}
                                  </div>
                                  <div className="text-sm font-bold text-gray-800">
                                    {entry.teamName}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

          {groups.map((group, idx) => {
            const groupMatches = getMatchesForGroup(group.id);
            const standings = isVolleyball ? [] : getGroupStandings(group.id);

            return (
              <div
                key={group.id}
                className="bg-white rounded-2xl shadow-xl overflow-hidden"
              >
                <div className="bg-linear-to-r from-indigo-400 to-sky-400 px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-white">
                    <span className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center font-bold text-lg">
                      {String.fromCharCode(65 + idx)}
                    </span>
                    <div>
                      <div className="text-2xl font-bold">{group.name}</div>
                      <div className="text-sm text-white/80">
                        {group.teams.length} teams
                        {isVolleyball
                          ? " · group draw only"
                          : ` · ${groupMatches.length} matches`}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  {isVolleyball ? (
                    <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-3 text-gray-700 font-semibold">
                        <span>👥</span> Group Draw
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                        {group.teams.map((team, tIdx) => (
                          <div
                            key={team.id}
                            className="px-4 py-3 bg-white rounded-lg border border-gray-200 text-gray-800 flex items-center gap-2"
                          >
                            <span className="text-gray-400">{tIdx + 1}.</span>
                            <span className="font-semibold">{team.name}</span>
                          </div>
                        ))}
                        {group.teams.length === 0 && (
                          <div className="text-gray-400 italic">
                            No teams assigned yet
                          </div>
                        )}
                      </div>
                      <div className="mt-3 text-sm text-gray-500">
                        Volleyball tournaments end at the group draw. No matches
                        or standings are tracked.
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                        <div className="flex items-center gap-2 mb-3 text-gray-700 font-semibold">
                          <span>📈</span> Standings
                        </div>
                        <div className="overflow-x-auto">
                          {renderStandingsTable(group.id)}
                        </div>
                      </div>

                      <div className="space-y-3">
                        <div className="flex items-center gap-2 text-gray-700 font-semibold">
                          <span>⚔️</span> Matches
                        </div>
                        {groupMatches.length === 0 && (
                          <div className="text-gray-400 italic bg-gray-50 border border-dashed border-gray-200 rounded-lg p-4 text-center">
                            No matches yet. Generate matches from the roll step
                            once each group has at least two teams.
                          </div>
                        )}
                        <div className="grid grid-cols-1 gap-3">
                          {groupMatches.map((match, matchIdx) =>
                            renderMatchCard(match, matchIdx)
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ResultsPage;
