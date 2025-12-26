import React, { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTournament } from "../context/TournamentContext";
import { getStepPath } from "../services/workflow";
import { calculateTeamDistribution } from "../services/teamDistribution";
import { Sport } from "../models/types";

const SetupPage: React.FC = () => {
  const navigate = useNavigate();
  const { createTournament } = useTournament();

  const [tournamentName, setTournamentName] = useState("Wintercup Tournament");
  const [sport, setSport] = useState<Sport>("Volleyball");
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

    if (totalTeams < 1) {
      alert("Please enter at least 1 team");
      return;
    }

    if (totalGroups < 2) {
      alert(
        "At least 2 groups are required because there is always a group stage."
      );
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
      teamNames,
      sport
    );
    if (newTournament) {
      navigate({ to: getStepPath("roll", newTournament) });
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
            <label className="block text-indigo-200 font-semibold mb-2">
              Tournament Name
            </label>
            <input
              type="text"
              value={tournamentName}
              onChange={(e) => setTournamentName(e.target.value)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-muted focus:ring-2 focus:ring-primary focus:border-transparent"
              required
            />
          </div>

          {/* Sport */}
          <div className="mb-6">
            <label className="block text-indigo-200 font-semibold mb-2">
              Sport
            </label>
            <select
              value={sport}
              onChange={(e) => setSport(e.target.value as Sport)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-muted focus:ring-2 focus:ring-primary focus:border-transparent"
            >
              <option value="Volleyball">Volleyball</option>
              <option value="Football">Football</option>
            </select>

            <div className="mt-3 p-4 bg-white/5 border border-white/10 rounded-xl text-sm text-indigo-200">
              <div className="text-white font-semibold mb-2">Rule stub</div>
              {sport === "Volleyball" ? (
                <ul className="list-disc list-inside space-y-1 text-white/80">
                  <li>Number of rounds per match</li>
                  <li>Points to win per round</li>
                  <li>Tie possible</li>
                  <li>Minutes per round</li>
                  <li>Minimum players per team</li>
                </ul>
              ) : (
                <ul className="list-disc list-inside space-y-1 text-white/80">
                  <li>Half time length</li>
                  <li>Minimum players per team</li>
                </ul>
              )}
              <p className="text-xs text-indigo-200 mt-2">
                Optional rules can be configured later; defaults are left empty
                for now.
              </p>
            </div>
          </div>

          {/* Team Count */}
          <div className="mb-6">
            <label className="block text-indigo-200 font-semibold mb-2">
              Number of Teams
            </label>
            <input
              type="number"
              min="1"
              value={totalTeams}
              onChange={(e) =>
                handleTeamCountChange(parseInt(e.target.value) || 1)
              }
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-muted focus:ring-2 focus:ring-primary focus:border-transparent"
              required
            />
          </div>

          {/* Group Count */}
          <div className="mb-6">
            <label className="block text-indigo-200 font-semibold mb-2">
              Number of Groups
            </label>
            <input
              type="number"
              min="2"
              max={totalTeams}
              value={totalGroups}
              onChange={(e) => setTotalGroups(parseInt(e.target.value) || 2)}
              className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-muted focus:ring-2 focus:ring-primary focus:border-transparent"
              required
            />
          </div>

          {/* Distribution Info */}
          <div className="mb-6 p-4 bg-primary/10 border border-primary/25 rounded-xl">
            <h3 className="font-semibold text-indigo-200 mb-2">
              Team Distribution:
            </h3>
            <div className="text-white">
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
            <label className="block text-indigo-200 font-semibold mb-2">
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
                  className="px-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-muted focus:ring-2 focus:ring-primary focus:border-transparent"
                  required
                />
              ))}
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            className="w-full  text-white font-bold py-4 px-6 rounded-xl bg-linear-to-r from-indigo-400 to-teal-400 hover:from-indigo-300 hover:to-teal-300 transition-all duration-200 border border-white/10 shadow-lg shadow-indigo-400/25"
          >
            Proceed to Group selection
          </button>
        </form>
      </div>
    </div>
  );
};

export default SetupPage;
