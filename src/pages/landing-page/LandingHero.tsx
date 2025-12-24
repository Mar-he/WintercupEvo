import React from "react";

type LandingHeroProps = {
  onCreate: () => void;
};

const LandingHero: React.FC<LandingHeroProps> = ({ onCreate }) => (
  <div className="bg-white/10 border border-white/20 rounded-2xl p-6 shadow-2xl">
    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
      <div>
        <p className="text-sm text-purple-200 uppercase tracking-widest">
          Current Workspace
        </p>
        <h1 className="text-4xl font-black text-white">Tournaments</h1>
        <p className="text-purple-200 mt-2">
          Select a tournament to continue, or start a new one.
        </p>
      </div>
      <div className="flex gap-3">
        <button
          onClick={onCreate}
          className="px-5 py-3 rounded-lg bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-500 hover:to-pink-500 text-white font-semibold shadow-lg shadow-purple-500/30 border border-white/10"
        >
          ➕ Create New Tournament
        </button>
      </div>
    </div>
  </div>
);

export default LandingHero;
