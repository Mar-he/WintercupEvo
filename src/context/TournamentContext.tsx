import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { Tournament, Team, Group, Match, Sport } from "../models/types";
import {
  assignNextTeamServerFn,
  bootstrapServerFn,
  createTournamentServerFn,
  deleteTournamentServerFn,
  finishTournamentServerFn,
  generateMatchesServerFn,
  loadTournamentServerFn,
  refreshTournamentsServerFn,
  renameTournamentServerFn,
  updateMatchScoreServerFn,
  startFinalRoundServerFn,
} from "../server/tournamentFns";
import { MatchPeriod } from "../models/types";

interface TournamentContextType {
  tournament: Tournament | null;
  tournaments: Tournament[];
  teams: Team[];
  groups: Group[];
  matches: Match[];

  // Setup actions
  createTournament: (
    name: string,
    totalTeams: number,
    totalGroups: number,
    teamNames: string[],
    sport: Sport
  ) => Promise<Tournament | null>;

  // Tournament management
  loadTournament: (tournamentId: number) => Promise<{
    tournament: Tournament;
    teams: Team[];
    groups: Group[];
    matches: Match[];
  } | null>;
  renameTournament: (
    tournamentId: number,
    name: string
  ) => Promise<Tournament | null>;
  deleteTournament: (tournamentId: number) => Promise<void>;
  refreshTournaments: () => Promise<void>;
  finishTournament: () => Promise<void>;

  // Roll actions
  assignNextTeamToRandomGroup: () => Promise<Team | null>;
  getUnassignedTeams: () => Team[];

  // Results actions
  generateMatches: () => Promise<void>;
  startFinalRound: () => Promise<void>;

  // Match scoring
  updateMatchScore: (matchId: number, periods: MatchPeriod[]) => Promise<void>;

  // Utility
  isLoading: boolean;
  error: string | null;

  // kind of sport
  sport: Sport | null;
}

const TournamentContext = createContext<TournamentContextType | undefined>(
  undefined
);

export const useTournament = () => {
  const context = useContext(TournamentContext);
  if (!context) {
    throw new Error("useTournament must be used within TournamentProvider");
  }
  return context;
};

interface TournamentProviderProps {
  children: ReactNode;
}

export const TournamentProvider: React.FC<TournamentProviderProps> = ({
  children,
}) => {
  const [tournament, setTournament] = useState<Tournament | null>(null);
  const [tournaments, setTournaments] = useState<Tournament[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [groups, setGroups] = useState<Group[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Bootstrap persistent state on mount via server functions
  useEffect(() => {
    const bootstrap = async () => {
      try {
        setIsLoading(true);
        const result = await bootstrapServerFn();

        setTournaments(result.tournaments);

        if (result.active) {
          setTournament(result.active.tournament);
          setTeams(result.active.teams);
          setGroups(result.active.groups);
          setMatches(result.active.matches);
        } else {
          setTournament(null);
          setTeams([]);
          setGroups([]);
          setMatches([]);
        }

        setError(null);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to bootstrap tournaments"
        );
      } finally {
        setIsLoading(false);
      }
    };

    bootstrap();
  }, []);

  const loadTournament = async (tournamentId: number) => {
    try {
      setIsLoading(true);
      const data = await loadTournamentServerFn({ data: { tournamentId } });
      if (!data) {
        setIsLoading(false);
        return null;
      }

      setTournament(data.tournament);
      setTeams(data.teams);
      setGroups(data.groups);
      setMatches(data.matches);
      setError(null);
      return data;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load tournament"
      );
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  const refreshTournaments = async () => {
    try {
      const result = await refreshTournamentsServerFn();
      setTournaments(result.tournaments);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh tournaments"
      );
    }
  };

  const renameTournament = async (
    tournamentId: number,
    name: string
  ): Promise<Tournament | null> => {
    try {
      const result = await renameTournamentServerFn({
        data: { tournamentId, name },
      });
      if (result.tournament) {
        setTournaments(result.tournaments);
        if (tournament && tournament.id === tournamentId) {
          setTournament(result.tournament);
        }
      }
      setError(null);
      return result.tournament ?? null;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to rename tournament"
      );
      return null;
    }
  };

  const deleteTournament = async (tournamentId: number) => {
    try {
      const result = await deleteTournamentServerFn({ data: { tournamentId } });
      setTournaments(result.tournaments);

      if (tournament && tournament.id === tournamentId) {
        setTournament(null);
        setTeams([]);
        setGroups([]);
        setMatches([]);
      }

      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete tournament"
      );
    }
  };

  const finishTournament = async () => {
    if (!tournament) return;

    try {
      const result = await finishTournamentServerFn({
        data: { tournamentId: tournament.id },
      });
      if (result.tournament) {
        setTournament(result.tournament);
      }
      setTournaments(result.tournaments);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to finish tournament"
      );
    }
  };

  const createTournament = async (
    name: string,
    totalTeams: number,
    totalGroups: number,
    teamNames: string[],
    sport: Sport
  ) => {
    try {
      const result = await createTournamentServerFn({
        data: { name, totalTeams, totalGroups, teamNames, sport },
      });

      setTournament(result.tournament);
      setTeams(result.teams);
      setGroups(result.groups);
      setMatches(result.matches);
      setTournaments(result.tournaments);
      setError(null);

      return result.tournament;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create tournament"
      );
      console.error(err);

      return null;
    }
  };

  const getUnassignedTeams = (): Team[] => {
    return teams.filter((team) => team.groupId === null);
  };

  const assignNextTeamToRandomGroup = async (): Promise<Team | null> => {
    if (!tournament) return null;

    try {
      const result = await assignNextTeamServerFn({
        data: { tournamentId: tournament.id },
      });
      if (!result) return null;

      setTeams(result.teams);
      setGroups(result.groups);
      setError(null);
      return result.assigned;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to assign team");
      return null;
    }
  };

  const generateMatches = async () => {
    if (!tournament) return;

    try {
      const result = await generateMatchesServerFn({
        data: { tournamentId: tournament.id },
      });
      setMatches(result.matches);
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to generate matches"
      );
    }
  };

  const startFinalRound = async () => {
    if (!tournament) return;

    try {
      const result = await startFinalRoundServerFn({
        data: { tournamentId: tournament.id },
      });
      if (result.matches) {
        setMatches(result.matches);
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start final round"
      );
    }
  };

  const updateMatchScore = async (matchId: number, periods: MatchPeriod[]) => {
    try {
      const result = await updateMatchScoreServerFn({
        data: { matchId, periods },
      });
      if (result?.match) {
        setMatches((prev) =>
          prev.map((m) => (m.id === matchId ? result.match! : m))
        );
      }
      setError(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update match score"
      );
    }
  };

  return (
    <TournamentContext.Provider
      value={{
        tournament,
        tournaments,
        teams,
        groups,
        matches,
        createTournament,
        loadTournament,
        refreshTournaments,
        renameTournament,
        deleteTournament,
        finishTournament,
        assignNextTeamToRandomGroup,
        getUnassignedTeams,
        generateMatches,
        startFinalRound,
        updateMatchScore,
        isLoading,
        error,
        sport: tournament ? tournament.sport : null,
      }}
    >
      {children}
    </TournamentContext.Provider>
  );
};
