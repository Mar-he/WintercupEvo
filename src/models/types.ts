export type Sport = "Volleyball" | "Football";

interface BaseRules {
  minPlayersPerTeam: number | null;
}

export interface VolleyballRules extends BaseRules {
  sport: "Volleyball";
  roundsPerMatch: number | null;
  pointsToWinPerRound: number | null;
  tiePossible: boolean | null;
  minutesPerRound: number | null;
}

export interface FootballRules extends BaseRules {
  sport: "Football";
  halfTimeLengthMinutes: number | null;
}

export type SportRules = VolleyballRules | FootballRules;

export const createDefaultRules = (sport: Sport): SportRules =>
  sport === "Volleyball"
    ? {
      sport,
      minPlayersPerTeam: null,
      roundsPerMatch: null,
      pointsToWinPerRound: null,
      tiePossible: null,
      minutesPerRound: null,
    }
    : {
      sport,
      minPlayersPerTeam: null,
      halfTimeLengthMinutes: null,
    };

export type MatchPeriodType = "half" | "set";

export interface MatchPeriod {
  index: number;
  label: string;
  type: MatchPeriodType;
  team1Score: number | null;
  team2Score: number | null;
}

export interface MatchSummary {
  totals: { team1: number; team2: number };
  setsWon?: { team1: number; team2: number };
  balls?: { team1: number; team2: number };
  pointsAwarded: { team1: number; team2: number };
  winnerTeamId: number | null;
  isDraw: boolean;
}

export interface MatchDetails {
  periods: MatchPeriod[];
  summary: MatchSummary;
}

export interface Tournament {
  id: number;
  name: string;
  sport: Sport;
  rules: SportRules;
  totalTeams: number;
  totalGroups: number;
  isFinished: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Team {
  id: number;
  tournamentId: number;
  name: string;
  groupId: number | null;
  assignedAt: Date | null;
}

export interface Group {
  id: number;
  tournamentId: number;
  name: string;
  teams: Team[];
}

export interface Match {
  id: number;
  groupId: number;
  team1Id: number;
  team2Id: number;
  status: 'pending' | 'in_progress' | 'completed';
  sport: Sport;
  details: MatchDetails;
  stage: 'group' | 'semi' | 'placement' | 'third_place' | 'final';
}

export type MatchStatus = Match['status'];
