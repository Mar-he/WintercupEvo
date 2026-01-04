import { createFileRoute } from "@tanstack/react-router";
import LandingPage from "../pages/landing-page/LandingPage";

export const Route = createFileRoute("/")({
  component: LandingPage,
});
