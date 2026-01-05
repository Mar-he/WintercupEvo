import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRoute,
} from "@tanstack/react-router";
import { TanStackRouterDevtools } from "@tanstack/react-router-devtools";
import React from "react";
import { TournamentProvider } from "../context/TournamentContext";
import { AuthProvider } from "../context/AuthContext";
import NavBar from "../components/NavBar";
import "../index.css";

function NotFound() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 text-white">
      <h1 className="text-4xl font-black">Page Not Found</h1>
      <p className="text-indigo-200">The route you requested does not exist.</p>
      <a
        href="/"
        className="px-4 py-2 rounded-lg font-semibold bg-white/20 border border-white/20 hover:bg-white/30 transition"
      >
        Go Home
      </a>
    </div>
  );
}

export const Route = createRootRoute({
  component: RootComponent,
  notFoundComponent: NotFound,
});

function RootComponent() {
  return (
    <RootDocument>
      <AuthProvider>
        <TournamentProvider>
          <div className="min-h-screen bg-linear-to-br from-[#111827] via-[#102133] to-[#0f2730]">
            <NavBar />
            <Outlet />
          </div>
        </TournamentProvider>
      </AuthProvider>
    </RootDocument>
  );
}

function RootDocument({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <TanStackRouterDevtools position="bottom-right" />
        <Scripts />
      </body>
    </html>
  );
}
