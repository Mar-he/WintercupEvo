import React from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { TournamentProvider } from "./context/TournamentContext";
import NavBar from "./components/NavBar";
import LandingPage from "./pages/landing-page/LandingPage";
import SetupPage from "./pages/SetupPage";
import RollPage from "./pages/RollPage";
import ResultsPage from "./pages/ResultsPage";
import WorkflowRoute from "./components/WorkflowRoute";

const App: React.FC = () => {
  return (
    <TournamentProvider>
      <Router>
        <div className="min-h-screen bg-linear-to-br from-[#111827] via-[#102133] to-[#0f2730]">
          <NavBar />
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/setup" element={<SetupPage />} />
            <Route
              path="/:tournamentId/:tournamentSlug/roll"
              element={
                <WorkflowRoute step="roll">
                  <RollPage />
                </WorkflowRoute>
              }
            />
            <Route
              path="/:tournamentId/:tournamentSlug/results"
              element={
                <WorkflowRoute step="results">
                  <ResultsPage />
                </WorkflowRoute>
              }
            />
          </Routes>
        </div>
      </Router>
    </TournamentProvider>
  );
};

export default App;
