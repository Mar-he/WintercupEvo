import React, { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useTournament } from "../../context/TournamentContext";
import { getStepPath } from "../../services/workflow";
import DeleteTournamentModal from "./DeleteTournamentModal";
import LandingHero from "./LandingHero";
import TournamentGrid from "./TournamentGrid";
import TournamentSection from "./TournamentSection";

const LandingPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    tournaments,
    isLoading,
    loadTournament,
    renameTournament,
    deleteTournament,
  } = useTournament();

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState("");
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);

  const ongoing = tournaments.filter((t) => !t.isFinished);
  const finished = tournaments.filter((t) => t.isFinished);

  const handleOpenTournament = async (tournamentId: number) => {
    const data = await loadTournament(tournamentId);
    if (!data) return;

    const hasUnassignedTeams = data.teams.some((team) => team.groupId === null);
    const targetStep = hasUnassignedTeams ? "roll" : "results";
    navigate({ to: getStepPath(targetStep, data.tournament) });
  };

  const handleSaveRename = async (tournamentId: number) => {
    if (!editingName.trim()) return;
    setIsActionLoading(true);
    await renameTournament(tournamentId, editingName.trim());
    setIsActionLoading(false);
    setEditingId(null);
    setEditingName("");
  };

  const handleDeleteConfirm = async () => {
    if (deleteId === null) return;
    setIsActionLoading(true);
    await deleteTournament(deleteId);
    setIsActionLoading(false);
    setDeleteId(null);
  };

  return (
    <>
      <div className="p-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <LandingHero onCreate={() => navigate({ to: "/setup" })} />

          <TournamentSection
            title="Ongoing"
            countLabel={`${ongoing.length} active`}
            isLoading={isLoading}
          >
            <TournamentGrid
              items={ongoing}
              editingId={editingId}
              editingName={editingName}
              isActionLoading={isActionLoading}
              onOpenTournament={handleOpenTournament}
              onStartRename={(id, name) => {
                setEditingId(id);
                setEditingName(name);
              }}
              onRenameChange={setEditingName}
              onSaveRename={handleSaveRename}
              onCancelRename={() => {
                setEditingId(null);
                setEditingName("");
              }}
              onDeleteRequest={setDeleteId}
            />
          </TournamentSection>

          <TournamentSection
            title="Finished"
            countLabel={`${finished.length} archived`}
            isLoading={isLoading}
          >
            <TournamentGrid
              items={finished}
              editingId={editingId}
              editingName={editingName}
              isActionLoading={isActionLoading}
              onOpenTournament={handleOpenTournament}
              onStartRename={(id, name) => {
                setEditingId(id);
                setEditingName(name);
              }}
              onRenameChange={setEditingName}
              onSaveRename={handleSaveRename}
              onCancelRename={() => {
                setEditingId(null);
                setEditingName("");
              }}
              onDeleteRequest={setDeleteId}
            />
          </TournamentSection>
        </div>
      </div>
      <DeleteTournamentModal
        open={deleteId !== null}
        onCancel={() => setDeleteId(null)}
        onConfirm={handleDeleteConfirm}
        isActionLoading={isActionLoading}
      />
    </>
  );
};

export default LandingPage;
