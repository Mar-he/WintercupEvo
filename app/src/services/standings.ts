import { Group, Match, Team } from "../models/types";
import { computeDetailsFromPeriods } from "./matchRules";

export interface TeamStanding {
  teamId: number;
  teamName: string;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  points: number;
  goalsFor?: number;
  goalsAgainst?: number;
  goalDifference?: number;
  setsWon?: number;
  setsLost?: number;
  ballsFor?: number;
  ballsAgainst?: number;
}

const emptyStanding = (team: Team): TeamStanding => ({
  teamId: team.id,
  teamName: team.name,
  played: 0,
  wins: 0,
  draws: 0,
  losses: 0,
  points: 0,
});

const finalizeFootball = (standing: TeamStanding, gf: number, ga: number) => {
  standing.goalsFor = (standing.goalsFor ?? 0) + gf;
  standing.goalsAgainst = (standing.goalsAgainst ?? 0) + ga;
  standing.goalDifference = (standing.goalsFor ?? 0) - (standing.goalsAgainst ?? 0);
};

const finalizeVolleyball = (standing: TeamStanding, setsWon: number, setsLost: number, ballsFor: number, ballsAgainst: number) => {
  standing.setsWon = (standing.setsWon ?? 0) + setsWon;
  standing.setsLost = (standing.setsLost ?? 0) + setsLost;
  standing.ballsFor = (standing.ballsFor ?? 0) + ballsFor;
  standing.ballsAgainst = (standing.ballsAgainst ?? 0) + ballsAgainst;
};

export const computeGroupStandings = (
  group: Group,
  teams: Team[],
  matches: Match[],
): TeamStanding[] => {
  const teamLookup = new Map(teams.map((t) => [t.id, t]));
  const standings = new Map<number, TeamStanding>();

  group.teams.forEach((team) => standings.set(team.id, emptyStanding(team)));

  matches.forEach((match) => {
    if (match.status !== 'completed') return;
    if (match.stage !== 'group') return; // only group stage counts toward group standings

    const t1 = teamLookup.get(match.team1Id);
    const t2 = teamLookup.get(match.team2Id);
    if (!t1 || !t2) return;

    const details = match.details ?? computeDetailsFromPeriods(match.details?.periods ?? [], match.sport, {
      team1Id: match.team1Id,
      team2Id: match.team2Id,
    });

    const s1 = standings.get(t1.id) ?? emptyStanding(t1);
    const s2 = standings.get(t2.id) ?? emptyStanding(t2);

    const { summary } = details;

    s1.played += 1;
    s2.played += 1;

    if (match.sport === "Football") {
      const gf1 = summary.totals.team1;
      const gf2 = summary.totals.team2;
      finalizeFootball(s1, gf1, gf2);
      finalizeFootball(s2, gf2, gf1);

      if (summary.isDraw) {
        s1.draws += 1;
        s2.draws += 1;
        s1.points += summary.pointsAwarded.team1;
        s2.points += summary.pointsAwarded.team2;
      } else {
        const winnerId = summary.winnerTeamId;
        if (winnerId === t1.id) {
          s1.wins += 1;
          s2.losses += 1;
          s1.points += summary.pointsAwarded.team1;
          s2.points += summary.pointsAwarded.team2;
        } else if (winnerId === t2.id) {
          s2.wins += 1;
          s1.losses += 1;
          s2.points += summary.pointsAwarded.team2;
          s1.points += summary.pointsAwarded.team1;
        }
      }
    } else {
      const setsWon1 = summary.setsWon?.team1 ?? 0;
      const setsWon2 = summary.setsWon?.team2 ?? 0;
      const ballsFor1 = summary.balls?.team1 ?? 0;
      const ballsFor2 = summary.balls?.team2 ?? 0;

      finalizeVolleyball(s1, setsWon1, setsWon2, ballsFor1, ballsFor2);
      finalizeVolleyball(s2, setsWon2, setsWon1, ballsFor2, ballsFor1);

      if (summary.isDraw) {
        s1.draws += 1;
        s2.draws += 1;
      } else if (summary.winnerTeamId === t1.id) {
        s1.wins += 1;
        s2.losses += 1;
      } else if (summary.winnerTeamId === t2.id) {
        s2.wins += 1;
        s1.losses += 1;
      }

      s1.points += summary.pointsAwarded.team1;
      s2.points += summary.pointsAwarded.team2;
    }

    standings.set(t1.id, s1);
    standings.set(t2.id, s2);
  });

  return Array.from(standings.values()).sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const goalDiffA = a.goalDifference ?? (a.setsWon ?? 0) - (a.setsLost ?? 0);
    const goalDiffB = b.goalDifference ?? (b.setsWon ?? 0) - (b.setsLost ?? 0);
    if (goalDiffB !== goalDiffA) return goalDiffB - goalDiffA;
    const secondaryA = a.goalsFor ?? a.ballsFor ?? 0;
    const secondaryB = b.goalsFor ?? b.ballsFor ?? 0;
    return secondaryB - secondaryA;
  });
};
