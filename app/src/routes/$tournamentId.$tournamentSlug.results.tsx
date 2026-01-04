import { createFileRoute } from "@tanstack/react-router";
import WorkflowRoute from "../components/WorkflowRoute";
import ResultsPage from "../pages/ResultsPage";

export const Route = createFileRoute("/$tournamentId/$tournamentSlug/results")({
  component: () => (
    <WorkflowRoute step="results">
      <ResultsPage />
    </WorkflowRoute>
  ),
});
