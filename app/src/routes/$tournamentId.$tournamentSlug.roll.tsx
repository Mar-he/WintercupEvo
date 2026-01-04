import { createFileRoute } from "@tanstack/react-router";
import WorkflowRoute from "../components/WorkflowRoute";
import RollPage from "../pages/RollPage";

export const Route = createFileRoute("/$tournamentId/$tournamentSlug/roll")({
  component: () => (
    <WorkflowRoute step="roll">
      <RollPage />
    </WorkflowRoute>
  ),
});
