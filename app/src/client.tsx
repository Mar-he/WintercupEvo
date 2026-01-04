import { StrictMode } from "react";
import { StartClient } from "@tanstack/react-start/client";
import { hydrateRoot } from "react-dom/client";
import "./index.css";

hydrateRoot(
  document,
  <StrictMode>
    <StartClient />
  </StrictMode>
);
