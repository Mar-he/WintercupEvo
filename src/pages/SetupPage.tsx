import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTournament } from "../context/TournamentContext";
import { getStepPath } from "../services/workflow";
import { calculateTeamDistribution } from "../services/teamDistribution";

const SetupPage: React.FC = () => {
  const navigate = useNavigate();
  const { createTournament } = useTournament();

  const [tournamentName, setTournamentName] = useState("Wintercup Tournament");
  const [totalTeams, setTotalTeams] = useState(8);
  const [totalGroups, setTotalGroups] = useState(2);
  const [teamNames, setTeamNames] = useState<string[]>(
    Array.from({ length: 8 }, (_, i) => `Team ${i + 1}`)
  );

  const handleTeamCountChange = (count: number) => {
    setTotalTeams(count);
    setTeamNames((prev) => {
      const newNames = [...prev];
      if (count > prev.length) {
        // Add new teams
        for (let i = prev.length; i < count; i++) {
          newNames.push(`Team ${i + 1}`);
        }
      } else {
        // Remove excess teams
        return newNames.slice(0, count);
      }
      return newNames;
    });
  };

  const handleTeamNameChange = (index: number, name: string) => {
    setTeamNames((prev) => {
      const newNames = [...prev];
      newNames[index] = name;
      return newNames;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (totalTeams < 1 || totalGroups < 1) {
      alert("Please enter at least 1 team and 1 group");
      return;
    }

    if (totalGroups > totalTeams) {
      alert("Number of groups cannot exceed number of teams");
      return;
    }

    const newTournament = await createTournament(
      tournamentName,
      totalTeams,
      totalGroups,
      teamNames
    );
    if (newTournament) {
      navigate(getStepPath("roll", newTournament));
    }
  };

  const distribution = calculateTeamDistribution(totalTeams, totalGroups);

  return (
    <div className="p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-5xl font-black text-white mb-8 text-center tracking-tight">
          Tournament Setup
        </h1>

        <form
          onSubmit={handleSubmit}
          className="bg-white/10 backdrop-blur-lg rounded-2xl shadow-2xl p-8 border border-white/20"
        >
          {/* Tournament Name */}
          <div className="mb-6">
            <label className="block text-purple-200 font-semibold mb-2">
              Tournament Name
            </label>
            <input
              type="text"
              value={tournamentName}
              onChange={(e) => setTournamentName(e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-purple-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>

          {/* Team Count */}
          <div className="mb-6">
            <label className="block text-purple-200 font-semibold mb-2">
              Number of Teams
            </label>
            <input
              type="number"
              min="1"
              value={totalTeams}
              onChange={(e) =>
                handleTeamCountChange(parseInt(e.target.value) || 1)
              }
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-purple-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>

          {/* Group Count */}
          <div className="mb-6">
            <label className="block text-purple-200 font-semibold mb-2">
              Number of Groups
            </label>
            <input
              type="number"
              min="1"
              max={totalTeams}
              value={totalGroups}
              onChange={(e) => setTotalGroups(parseInt(e.target.value) || 1)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-purple-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              required
            />
          </div>

          {/* Distribution Info */}
          <div className="mb-6 p-4 bg-purple-500/20 border border-purple-400/30 rounded-xl">
            <h3 className="font-semibold text-purple-200 mb-2">
              Team Distribution:
            </h3>
            <div className="text-purple-100">
              {distribution.map((count, i) => (
                <div key={i}>
                  Group {String.fromCharCode(65 + i)}: {count} team
                  {count !== 1 ? "s" : ""}
                </div>
              ))}
            </div>
          </div>

          {/* Team Names */}
          <div className="mb-6">
            <label className="block text-purple-200 font-semibold mb-2">
              Team Names
            </label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto pr-2">
              {teamNames.map((name, index) => (
                <input
                  key={index}
                  type="text"
                  value={name}
                  onChange={(e) => handleTeamNameChange(index, e.target.value)}
                  placeholder={`Team ${index + 1}`}
                  className="px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-purple-300 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  required
                />
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full bg-linear-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-bold py-4 px-6 rounded-xl transition-all duration-300 hover:scale-[1.02] hover:shadow-lg hover:shadow-purple-500/50"
          >
            Proceed to Group selection
          </button>
        </form>
      </div>
    </div>
  );
};

export default SetupPage;
