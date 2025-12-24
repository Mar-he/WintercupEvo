import React from "react";

type TournamentSectionProps = {
  title: string;
  countLabel: string;
  isLoading: boolean;
  children: React.ReactNode;
};

const TournamentSection: React.FC<TournamentSectionProps> = ({
  title,
  countLabel,
  isLoading,
  children,
}) => (
  <div className="bg-white/5 border border-white/10 rounded-2xl p-6 shadow-xl">
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-2xl font-bold text-white">{title}</h2>
      <span className="text-sm text-purple-200">{countLabel}</span>
    </div>
    {isLoading ? (
      <div className="text-purple-200">Loading tournaments...</div>
    ) : (
      children
    )}
  </div>
);

export default TournamentSection;
