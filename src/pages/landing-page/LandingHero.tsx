import React from "react";

type LandingHeroProps = {
  onCreate: () => void;
};

const LandingHero: React.FC<LandingHeroProps> = ({ onCreate }) => (
  <div className="bg-white/10 border border-white/20 rounded-2xl p-6 shadow-2xl">
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <p className="text-sm text-indigo-100 uppercase tracking-widest">
          Current Workspace
        </p>
        <h1 className="text-4xl font-black text-white">Tournaments</h1>
        <p className="text-indigo-100 mt-2">
          Select a tournament to continue, or start a new one.
        </p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={onCreate}
          className="px-5 py-3 rounded-lg bg-gradient-to-r from-indigo-400 to-teal-400 hover:from-indigo-300 hover:to-teal-300 text-white font-semibold shadow-lg shadow-indigo-400/25 border border-white/10"
        >
          ➕ Create New Tournament
        </button>
      </div>
    </div>
  </div>
);

export default LandingHero;
