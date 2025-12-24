import React, { useState, useEffect, useCallback, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useTournament } from "../context/TournamentContext";
import Dice3D from "../components/Dice3D";
import Confetti from "../components/Confetti";
import { soundService } from "../services/soundService";
import { getStepPath } from "../services/workflow";

const RollPage: React.FC = () => {
  const navigate = useNavigate();
  const { tournamentId } = useParams();
  const {
    tournament,
    groups,
    teams,
    assignNextTeamToRandomGroup,
    getUnassignedTeams,
    generateMatches,
  } = useTournament();

  const [isRolling, setIsRolling] = useState(false);
  const [currentRoll, setCurrentRoll] = useState<number | null>(null);
  const [lastAssignedTeam, setLastAssignedTeam] = useState<string | null>(null);
  const [lastAssignedGroup, setLastAssignedGroup] = useState<string | null>(
    null
  );
  const [showConfetti, setShowConfetti] = useState(false);
  const [recentlyAssigned, setRecentlyAssigned] = useState<number | null>(null);
  const prevAllAssignedRef = useRef(false);

  const unassignedTeams = getUnassignedTeams();
  const allTeamsAssigned = unassignedTeams.length === 0;

  useEffect(() => {
    if (!tournament) {
      navigate("/");
      return;
    }

    if (tournamentId && Number(tournamentId) !== tournament.id) {
      navigate(getStepPath("roll", tournament), { replace: true });
    }
  }, [tournament, navigate, tournamentId]);

  // Play final celebration when all teams are assigned
  useEffect(() => {
    if (!tournament) return;

    const wasAllAssigned = prevAllAssignedRef.current;
    if (allTeamsAssigned && !wasAllAssigned && teams.length > 0) {
      soundService.playFinalCelebrationSound();
      setShowConfetti(true);
      setTimeout(() => setShowConfetti(false), 3000);
    }

    prevAllAssignedRef.current = allTeamsAssigned;
  }, [allTeamsAssigned, tournament, teams.length]);

  const handleRoll = async () => {
    if (isRolling || allTeamsAssigned) return;

    setIsRolling(true);
    setLastAssignedTeam(null);
    setLastAssignedGroup(null);

    // Play roll sound
    soundService.playSpinSound();

    // Play tick sounds during animation
    const tickInterval = setInterval(() => {
      soundService.playTickSound();
    }, 100);

    // Wait for dice animation
    setTimeout(async () => {
      clearInterval(tickInterval);

      // Assign team to group
      const assignedTeam = await assignNextTeamToRandomGroup();

      if (assignedTeam && assignedTeam.groupId) {
        const groupIndex = groups.findIndex(
          (g) => g.id === assignedTeam.groupId
        );
        const group = groups[groupIndex];

        setCurrentRoll(groupIndex + 1);
        setLastAssignedTeam(assignedTeam.name);
        setLastAssignedGroup(group?.name || "");
        setRecentlyAssigned(assignedTeam.id);

        // Play celebration sound
        soundService.playCelebrationSound();
        setShowConfetti(true);

        setTimeout(() => {
          setShowConfetti(false);
          setRecentlyAssigned(null);
        }, 1500);
      }

      setTimeout(() => {
        setIsRolling(false);
      }, 500);
    }, 1600);
  };

  const handleFinish = async () => {
    await generateMatches();
    if (tournament) {
      navigate(getStepPath("results", tournament));
    }
  };

  const handleRollComplete = useCallback(() => {
    // Animation complete callback
  }, []);

  if (!tournament) return null;

  // Get teams for a specific group
  const getGroupTeams = (groupId: number) => {
    return teams.filter((t) => t.groupId === groupId);
  };

  return (
    <div className="p-8">
      <Confetti active={showConfetti} duration={2000} />

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-5xl font-black text-white mb-2 tracking-tight">
            🎲 Team Assignment
          </h1>
          <p className="text-purple-200 text-lg">{tournament.name}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Dice Area */}
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-6 text-center">
              {allTeamsAssigned ? "🎉 All Teams Assigned!" : "Roll the Dice!"}
            </h2>

            {/* 3D Dice */}
            <div className="mb-8">
              <Dice3D
                value={currentRoll}
                maxValue={groups.length}
                isRolling={isRolling}
                onRollComplete={handleRollComplete}
              />
            </div>

            {/* Group Letter Display */}
            {currentRoll && !isRolling && (
              <div className="text-center mb-6 animate-bounce-in">
                <span className="text-6xl font-black text-white">
                  Group {String.fromCharCode(64 + currentRoll)}
                </span>
              </div>
            )}

            {/* Last Assignment */}
            {lastAssignedTeam && lastAssignedGroup && !isRolling && (
              <div className="mb-6 p-4 bg-gradient-to-r from-green-500/20 to-emerald-500/20 border-2 border-green-400/50 rounded-xl animate-bounce-in">
                <p className="text-center text-white">
                  <span className="font-bold text-xl">{lastAssignedTeam}</span>
                  <br />
                  <span className="text-green-300">assigned to</span>
                  <br />
                  <span className="font-black text-2xl text-green-400">
                    {lastAssignedGroup}
                  </span>
                </p>
              </div>
            )}

            {/* Roll Button */}
            {!allTeamsAssigned ? (
              <button
                onClick={handleRoll}
                disabled={isRolling}
                className={`
                  w-full py-5 rounded-xl font-bold text-xl transition-all duration-300
                  ${
                    isRolling
                      ? "bg-gray-600 cursor-not-allowed text-gray-400"
                      : "bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white hover:scale-105 hover:shadow-lg hover:shadow-purple-500/50 animate-pulse-glow"
                  }
                `}
              >
                {isRolling ? (
                  <span className="flex items-center justify-center gap-3">
                    <svg className="animate-spin h-6 w-6" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    Rolling...
                  </span>
                ) : (
                  `🎲 Roll for ${unassignedTeams[0]?.name || "Next Team"}`
                )}
              </button>
            ) : (
              <button
                onClick={handleFinish}
                className="w-full py-5 rounded-xl font-bold text-xl bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-400 hover:to-emerald-400 text-white transition-all duration-300 hover:scale-105 hover:shadow-lg hover:shadow-green-500/50"
              >
                🏆 View Results →
              </button>
            )}

            {/* Progress Bar */}
            <div className="mt-8">
              <div className="flex justify-between text-sm text-purple-200 mb-2">
                <span>Progress</span>
                <span className="font-bold">
                  {tournament.totalTeams - unassignedTeams.length} /{" "}
                  {tournament.totalTeams} teams
                </span>
              </div>
              <div className="w-full bg-white/10 rounded-full h-4 overflow-hidden">
                <div
                  className="bg-gradient-to-r from-purple-500 to-pink-500 h-4 rounded-full transition-all duration-700 ease-out"
                  style={{
                    width: `${
                      ((tournament.totalTeams - unassignedTeams.length) /
                        tournament.totalTeams) *
                      100
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          {/* Current Groups Display */}
          <div className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20">
            <h2 className="text-2xl font-bold text-white mb-6">
              📋 Current Groups
            </h2>

            <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
              {groups.map((group, index) => {
                const groupTeams = getGroupTeams(group.id);
                const colors = [
                  "from-red-500/20 to-red-600/20 border-red-400/50",
                  "from-blue-500/20 to-blue-600/20 border-blue-400/50",
                  "from-green-500/20 to-green-600/20 border-green-400/50",
                  "from-yellow-500/20 to-yellow-600/20 border-yellow-400/50",
                  "from-purple-500/20 to-purple-600/20 border-purple-400/50",
                  "from-pink-500/20 to-pink-600/20 border-pink-400/50",
                  "from-indigo-500/20 to-indigo-600/20 border-indigo-400/50",
                  "from-orange-500/20 to-orange-600/20 border-orange-400/50",
                ];
                const colorClass = colors[index % colors.length];

                return (
                  <div
                    key={group.id}
                    className={`bg-gradient-to-r ${colorClass} border-2 rounded-xl p-4 transition-all duration-300`}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="font-bold text-lg text-white flex items-center gap-2">
                        <span className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center text-sm">
                          {String.fromCharCode(65 + index)}
                        </span>
                        {group.name}
                      </h3>
                      <span className="text-sm text-white/70 bg-white/10 px-3 py-1 rounded-full">
                        {groupTeams.length} team
                        {groupTeams.length !== 1 ? "s" : ""}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {groupTeams.length > 0 ? (
                        groupTeams.map((team) => (
                          <div
                            key={team.id}
                            className={`
                              px-4 py-2 bg-white/10 rounded-lg text-white
                              ${
                                team.id === recentlyAssigned
                                  ? "animate-slide-in ring-2 ring-green-400"
                                  : ""
                              }
                            `}
                          >
                            {team.name}
                          </div>
                        ))
                      ) : (
                        <div className="px-4 py-2 text-white/40 italic text-center">
                          Waiting for teams...
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Remaining Teams */}
        {unassignedTeams.length > 0 && (
          <div className="mt-8 bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-6 border border-white/20">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
              <span className="text-2xl">⏳</span>
              Remaining Teams
              <span className="ml-auto bg-yellow-500/20 text-yellow-300 px-3 py-1 rounded-full text-sm">
                {unassignedTeams.length} remaining
              </span>
            </h3>
            <div className="flex flex-wrap gap-3">
              {unassignedTeams.map((team, index) => (
                <span
                  key={team.id}
                  className={`
                    px-4 py-2 bg-gradient-to-r from-yellow-500/20 to-orange-500/20 
                    border-2 border-yellow-400/50 rounded-xl text-white
                    transition-all duration-300
                    ${index === 0 ? "ring-2 ring-yellow-400 animate-pulse" : ""}
                  `}
                >
                  {index === 0 && <span className="mr-2">→</span>}
                  {team.name}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Back Button */}
        <div className="mt-6 text-center">
          <button
            onClick={() => navigate("/")}
            className="text-purple-300 hover:text-white transition-colors duration-200"
          >
            ← Back to Tournaments
          </button>
        </div>
      </div>
    </div>
  );
};

export default RollPage;
