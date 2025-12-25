import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import { Tournament, Team, Group, Match, Sport } from "../models/types";
import { dbService } from "../services/database";
import {
  calculateTeamDistribution,
  getRandomGroupIndex,
} from "../services/teamDistribution";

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

  // Initialize database on mount
  useEffect(() => {
    const initializeDB = async () => {
      try {
        await dbService.initialize();

        // Load all tournaments
        const allTournaments = await dbService.getAllTournaments();
        setTournaments(allTournaments);

        // Load latest tournament if exists
        const latestTournament = await dbService.getLatestTournament();
        if (latestTournament) {
          setTournament(latestTournament);
          const data = await loadTournamentData(latestTournament.id);
          if (data) {
            setTeams(data.teams);
            setGroups(data.groups);
            setMatches(data.matches);
          }
        }

        setIsLoading(false);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to initialize database"
        );
        setIsLoading(false);
      }
    };

    initializeDB();
  }, []);

  const loadTournamentData = async (tournamentId: number) => {
    const loadedTeams = await dbService.getTeamsByTournament(tournamentId);
    const loadedGroups = await dbService.getGroupsByTournament(tournamentId);
    const loadedMatches = await dbService.getMatchesByTournament(tournamentId);

    return { teams: loadedTeams, groups: loadedGroups, matches: loadedMatches };
  };

  const loadTournament = async (tournamentId: number) => {
    try {
      setIsLoading(true);
      const tournamentData = await dbService.getTournament(tournamentId);
      if (tournamentData) {
        const data = await loadTournamentData(tournamentId);
        setTournament(tournamentData);
        setTeams(data.teams);
        setGroups(data.groups);
        setMatches(data.matches);
        setIsLoading(false);
        return { tournament: tournamentData, ...data };
      }
      setIsLoading(false);
      return null;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load tournament"
      );
      setIsLoading(false);
      return null;
    }
  };

  const refreshTournaments = async () => {
    try {
      const allTournaments = await dbService.getAllTournaments();
      setTournaments(allTournaments);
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
      const updated = await dbService.renameTournament(tournamentId, name);
      if (updated) {
        setTournaments((prev) =>
          prev.map((t) => (t.id === tournamentId ? updated : t))
        );
        if (tournament && tournament.id === tournamentId) {
          setTournament(updated);
        }
      }
      return updated;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to rename tournament"
      );
      return null;
    }
  };

  const deleteTournament = async (tournamentId: number) => {
    try {
      await dbService.deleteTournament(tournamentId);
      await refreshTournaments();

      if (tournament && tournament.id === tournamentId) {
        setTournament(null);
        setTeams([]);
        setGroups([]);
        setMatches([]);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete tournament"
      );
    }
  };

  const finishTournament = async () => {
    if (!tournament) return;

    try {
      await dbService.finishTournament(tournament.id);
      setTournament({ ...tournament, isFinished: true });
      await refreshTournaments();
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
      // Create tournament
      const newTournament = await dbService.createTournament(
        name,
        totalTeams,
        totalGroups,
        sport
      );
      setTournament(newTournament);

      // Create teams
      const newTeams = await Promise.all(
        teamNames.map((teamName) =>
          dbService.createTeam(newTournament.id, teamName)
        )
      );
      setTeams(newTeams);

      // Create groups
      const newGroups: Group[] = [];
      for (let i = 0; i < totalGroups; i++) {
        const group = await dbService.createGroup(
          newTournament.id,
          `Group ${String.fromCharCode(65 + i)}`
        );
        newGroups.push(group);
      }
      setGroups(newGroups);

      setMatches([]);

      // Refresh tournaments list
      await refreshTournaments();

      return newTournament;
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create tournament"
      );
      return null;
    }
  };

  const getUnassignedTeams = (): Team[] => {
    return teams.filter((team) => team.groupId === null);
  };

  const assignNextTeamToRandomGroup = async (): Promise<Team | null> => {
    const unassignedTeams = getUnassignedTeams();

    if (unassignedTeams.length === 0 || !tournament) {
      return null;
    }

    // Calculate distribution and current counts
    const distribution = calculateTeamDistribution(
      tournament.totalTeams,
      tournament.totalGroups
    );
    const currentCounts = groups.map(
      (group) => teams.filter((team) => team.groupId === group.id).length
    );

    // Get random group index based on weighted distribution
    const groupIndex = getRandomGroupIndex(distribution, currentCounts);
    const selectedGroup = groups[groupIndex];

    // Assign first unassigned team to selected group
    const teamToAssign = unassignedTeams[0];
    await dbService.assignTeamToGroup(teamToAssign.id, selectedGroup.id);

    // Update local state
    const updatedTeams = teams.map((team) =>
      team.id === teamToAssign.id
        ? { ...team, groupId: selectedGroup.id, assignedAt: new Date() }
        : team
    );
    setTeams(updatedTeams);

    // Update groups
    const updatedGroups = groups.map((group) => ({
      ...group,
      teams: updatedTeams.filter((team) => team.groupId === group.id),
    }));
    setGroups(updatedGroups);

    return updatedTeams.find((t) => t.id === teamToAssign.id) || null;
  };

  const generateMatches = async () => {
    if (!tournament) return;

    const allMatches: Match[] = [];

    for (const group of groups) {
      const groupTeamIds = group.teams.map((team) => team.id);
      if (groupTeamIds.length >= 2) {
        const groupMatches = await dbService.generateRoundRobinMatches(
          group.id,
          groupTeamIds
        );
        allMatches.push(...groupMatches);
      }
    }

    setMatches(allMatches);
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
        isLoading,
        error,
        sport: tournament ? tournament.sport : null,
      }}
    >
      {children}
    </TournamentContext.Provider>
  );
};
