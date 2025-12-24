import React from "react";
import { Tournament } from "../../models/types";

type TournamentGridProps = {
  items: Tournament[];
  editingId: number | null;
  editingName: string;
  isActionLoading: boolean;
  onOpenTournament: (tournamentId: number) => Promise<void> | void;
  onStartRename: (tournamentId: number, currentName: string) => void;
  onRenameChange: (value: string) => void;
  onSaveRename: (tournamentId: number) => Promise<void>;
  onCancelRename: () => void;
  onDeleteRequest: (tournamentId: number) => void;
};

const TournamentGrid: React.FC<TournamentGridProps> = ({
  items,
  editingId,
  editingName,
  isActionLoading,
  onOpenTournament,
  onStartRename,
  onRenameChange,
  onSaveRename,
  onCancelRename,
  onDeleteRequest,
}) => (
  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    {items.map((tournament) => {
      const isEditing = editingId === tournament.id;

      return (
        <div
          key={tournament.id}
          className="bg-white/10 border border-white/10 rounded-xl p-4 shadow-lg hover:shadow-xl transition-shadow"
        >
          <div className="flex items-center justify-between mb-2">
            {isEditing ? (
              <input
                value={editingName}
                onChange={(e) => onRenameChange(e.target.value)}
                className="text-lg font-bold text-white bg-white/10 border border-white/20 rounded px-2 py-1 w-full mr-3"
                autoFocus
              />
            ) : (
              <h3 className="text-lg font-bold text-white truncate">
                {tournament.name}
              </h3>
            )}
            {tournament.isFinished ? (
              <span className="text-xs bg-emerald-400/15 text-emerald-100 px-2 py-1 rounded-full border border-emerald-300/30">
                Finished
              </span>
            ) : (
              <span className="text-xs bg-indigo-400/15 text-indigo-100 px-2 py-1 rounded-full border border-indigo-300/30">
                Ongoing
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mb-3 text-sm text-indigo-200">
            <span className="bg-white/10 px-2 py-1 rounded">
              #{tournament.id}
            </span>
            <span>{tournament.totalTeams} teams</span>
            <span>· {tournament.totalGroups} groups</span>
          </div>
          <p className="text-indigo-200 text-sm mb-3">
            Created {new Date(tournament.createdAt).toLocaleString()}
          </p>
          <p className="text-xs text-indigo-200 mb-4">
            Last updated {new Date(tournament.updatedAt).toLocaleString()}
          </p>
          <div className="flex gap-2">
            <button
              onClick={async () => onOpenTournament(tournament.id)}
              className="flex-1 px-2 py-2 rounded-lg bg-white/20 hover:bg-white/30 text-white font-semibold transition-colors"
            >
              Open {tournament.isFinished ? "results" : "trnmnt"}
            </button>

            {isEditing ? (
              <>
                <button
                  disabled={!editingName.trim() || isActionLoading}
                  onClick={async () => onSaveRename(tournament.id)}
                  className="px- py-2 rounded-lg bg-green-600 hover:bg-green-500 text-white text-sm disabled:opacity-70"
                >
                  Save
                </button>
                <button
                  onClick={onCancelRename}
                  className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
                >
                  Cancel
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => onStartRename(tournament.id, tournament.name)}
                  className="px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white font-semibold transition-colors"
                >
                  Rename
                </button>
                <button
                  onClick={() => onDeleteRequest(tournament.id)}
                  className="px-3 py-2 rounded-lg bg-red-500/20 hover:bg-red-500/30 border border-red-400/40 text-white font-semibold transition-colors"
                >
                  🗑 Delete
                </button>
              </>
            )}
          </div>
        </div>
      );
    })}
    {items.length === 0 && (
      <div className="col-span-full text-center text-purple-200 py-6">
        Nothing here yet.
      </div>
    )}
  </div>
);

export default TournamentGrid;
