import { Tournament, Team } from "../models/types";

export type WorkflowStep = "setup" | "roll" | "results";

export interface WorkflowState {
  tournament: Tournament | null;
  teams: Team[];
}

const stepConfig: Record<WorkflowStep, { requires: WorkflowStep[] }> = {
  setup: { requires: [] },
  roll: { requires: ["setup"] },
  results: { requires: ["roll"] },
};

export const slugifyTournamentName = (name: string): string =>
  name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

const isStepComplete = (step: WorkflowStep, state: WorkflowState): boolean => {
  switch (step) {
    case "setup":
      return Boolean(state.tournament);
    case "roll":
      return (
        Boolean(state.tournament) &&
        state.teams.length > 0 &&
        state.teams.every((t) => t.groupId !== null)
      );
    case "results":
      // Currently results require roll to be complete. Extend here as new steps are added.
      return isStepComplete("roll", state);
    default:
      return false;
  }
};

export const canAccessStep = (
  step: WorkflowStep,
  state: WorkflowState
): boolean => stepConfig[step].requires.every((req) => isStepComplete(req, state));

export const getBlockingStep = (
  step: WorkflowStep,
  state: WorkflowState
): WorkflowStep | null => {
  const missingDependency = stepConfig[step].requires.find(
    (req) => !isStepComplete(req, state)
  );
  return missingDependency || null;
};

export const getStepPath = (
  step: WorkflowStep,
  tournament?: Tournament | null
): string => {
  if (step === "setup" || !tournament) return "/";

  const slug = slugifyTournamentName(tournament.name || "tournament");
  return `/${tournament.id}/${slug}/${step}`;
};

export const getRedirectPathForStep = (
  step: WorkflowStep,
  state: WorkflowState
): string | null => {
  const blockingStep = getBlockingStep(step, state);
  if (!blockingStep) return null;
  if (blockingStep === "setup") return "/";
  return getStepPath(blockingStep, state.tournament || undefined);
};

export const getDeepestAvailableStep = (state: WorkflowState): WorkflowStep => {
  if (isStepComplete("results", state)) return "results";
  if (isStepComplete("setup", state)) return "roll";
  return "setup";
};
