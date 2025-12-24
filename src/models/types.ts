export interface Tournament {
  id: number;
  name: string;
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
}

export type MatchStatus = Match['status'];
