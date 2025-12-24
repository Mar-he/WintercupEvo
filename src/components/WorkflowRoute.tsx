import React, { useEffect, useState } from "react";
import { Navigate, useParams } from "react-router-dom";
import { useTournament } from "../context/TournamentContext";
import {
  WorkflowStep,
  canAccessStep,
  getRedirectPathForStep,
  getStepPath,
  slugifyTournamentName,
} from "../services/workflow";

interface WorkflowRouteProps {
  step: WorkflowStep;
  children: React.ReactElement;
}

const WorkflowRoute: React.FC<WorkflowRouteProps> = ({ step, children }) => {
  const { tournamentId, tournamentSlug } = useParams();
  const { tournament, teams, loadTournament, isLoading } = useTournament();
  const [isSyncing, setIsSyncing] = useState(false);

  const parsedId = tournamentId ? Number(tournamentId) : null;

  useEffect(() => {
    if (!parsedId) return;
    if (!tournament || tournament.id !== parsedId) {
      setIsSyncing(true);
      loadTournament(parsedId).finally(() => setIsSyncing(false));
    }
  }, [parsedId, tournament, loadTournament]);

  if (isLoading || isSyncing) {
    return null;
  }

  const state = { tournament, teams };

  // Redirect to canonical slug if mismatched
  if (tournament && tournamentSlug) {
    const canonicalSlug = slugifyTournamentName(tournament.name || "");
    if (parsedId === tournament.id && canonicalSlug !== tournamentSlug) {
      return <Navigate to={getStepPath(step, tournament)} replace />;
    }
  }

  const allowed = canAccessStep(step, state);
  if (!allowed) {
    const redirect = getRedirectPathForStep(step, state) || "/";
    return <Navigate to={redirect} replace />;
  }

  return children;
};

export default WorkflowRoute;
