import { MatchDetails, MatchPeriod, MatchSummary, Sport } from "../models/types";

const halfLabels = ["1st Half", "2nd Half"];
const volleyballSetLabels = ["Set 1", "Set 2", "Set 3"];

export const createDefaultMatchDetails = (sport: Sport): MatchDetails => {
  const periods: MatchPeriod[] =
    sport === "Football"
      ? halfLabels.map((label, index) => ({
        index,
        label,
        type: "half",
        team1Score: null,
        team2Score: null,
      }))
      : volleyballSetLabels.map((label, index) => ({
        index,
        label,
        type: "set",
        team1Score: null,
        team2Score: null,
      }));

  return computeDetailsFromPeriods(periods, sport);
};

const computeFootballSummary = (periods: MatchPeriod[], team1Id?: number, team2Id?: number): MatchSummary => {
  const totals = periods.reduce(
    (acc, period) => {
      acc.team1 += Number(period.team1Score ?? 0);
      acc.team2 += Number(period.team2Score ?? 0);
      return acc;
    },
    { team1: 0, team2: 0 },
  );

  const isDraw = totals.team1 === totals.team2;
  const winnerTeamId = isDraw ? null : totals.team1 > totals.team2 ? team1Id ?? null : team2Id ?? null;

  return {
    totals,
    pointsAwarded: {
      team1: isDraw ? 1 : totals.team1 > totals.team2 ? 3 : 0,
      team2: isDraw ? 1 : totals.team2 > totals.team1 ? 3 : 0,
    },
    winnerTeamId,
    isDraw,
  };
};

const computeVolleyballSummary = (periods: MatchPeriod[], team1Id?: number, team2Id?: number): MatchSummary => {
  let team1Sets = 0;
  let team2Sets = 0;
  let ballsTeam1 = 0;
  let ballsTeam2 = 0;

  periods.forEach((period) => {
    const t1 = period.team1Score;
    const t2 = period.team2Score;
    if (t1 === null || t2 === null) return;

    ballsTeam1 += t1;
    ballsTeam2 += t2;
    if (t1 > t2) team1Sets += 1;
    if (t2 > t1) team2Sets += 1;
  });

  const isDraw = team1Sets === team2Sets;
  const winnerTeamId = isDraw ? null : team1Sets > team2Sets ? team1Id ?? null : team2Id ?? null;

  return {
    totals: { team1: team1Sets, team2: team2Sets },
    setsWon: { team1: team1Sets, team2: team2Sets },
    balls: { team1: ballsTeam1, team2: ballsTeam2 },
    pointsAwarded: { team1: team1Sets, team2: team2Sets },
    winnerTeamId,
    isDraw,
  };
};

export const computeDetailsFromPeriods = (
  periods: MatchPeriod[],
  sport: Sport,
  teamIds?: { team1Id: number; team2Id: number },
): MatchDetails => {
  const summary =
    sport === "Football"
      ? computeFootballSummary(periods, teamIds?.team1Id, teamIds?.team2Id)
      : computeVolleyballSummary(periods, teamIds?.team1Id, teamIds?.team2Id);

  return { periods, summary };
};

export const mergePeriods = (
  current: MatchPeriod[],
  updates: MatchPeriod[],
): MatchPeriod[] => {
  const map = new Map<number, MatchPeriod>();
  current.forEach((p) => map.set(p.index, { ...p }));
  updates.forEach((p) => map.set(p.index, { ...map.get(p.index), ...p } as MatchPeriod));
  return Array.from(map.values()).sort((a, b) => a.index - b.index);
};

export const isMatchComplete = (details: MatchDetails): boolean => {
  const isVolleyball = details.periods.every((p) => p.type === "set");

  if (isVolleyball) {
    const hasPartial = details.periods.some(
      (p) => (p.team1Score === null) !== (p.team2Score === null),
    );
    if (hasPartial) return false;

    const firstTwoFilled = details.periods
      .slice(0, 2)
      .every((p) => p.team1Score !== null && p.team2Score !== null);

    return firstTwoFilled;
  }

  return details.periods.every((p) => p.team1Score !== null && p.team2Score !== null);
};
