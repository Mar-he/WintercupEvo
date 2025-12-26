import { createServerFn } from '@tanstack/react-start'
import { ensureDb } from './db'
import type { Team, Group, Match, Sport } from '../models/types'
import { calculateTeamDistribution, getRandomGroupIndex } from '../services/teamDistribution'
import { computeDetailsFromPeriods, mergePeriods, isMatchComplete } from '../services/matchRules'
import { MatchPeriod } from '../models/types'
import { computeGroupStandings } from '../services/standings'

async function loadTournamentData(tournamentId: number) {
  const db = await ensureDb()
  const teams = await db.getTeamsByTournament(tournamentId)
  const groups = await db.getGroupsByTournament(tournamentId)
  const matches = await db.getMatchesByTournament(tournamentId)
  return { teams, groups, matches }
}

export const bootstrapServerFn = createServerFn({ method: 'GET' }).handler(
  async () => {
    const db = await ensureDb()
    const tournaments = await db.getAllTournaments()
    const latest = await db.getLatestTournament()

    if (latest) {
      const data = await loadTournamentData(latest.id)
      return { tournaments, active: { tournament: latest, ...data } }
    }

    return { tournaments, active: null }
  },
)

export const loadTournamentServerFn = createServerFn({ method: 'GET' })
  .inputValidator((data: { tournamentId: number }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()
    const tournament = await db.getTournament(data.tournamentId)
    if (!tournament) return null
    const details = await loadTournamentData(data.tournamentId)
    return { tournament, ...details }
  })

export const createTournamentServerFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { name: string; totalTeams: number; totalGroups: number; teamNames: string[]; sport: Sport }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()
    const tournament = await db.createTournament(
      data.name,
      data.totalTeams,
      data.totalGroups,
      data.sport,
    )

    const teams: Team[] = []
    for (const teamName of data.teamNames) {
      const team = await db.createTeam(tournament.id, teamName)
      teams.push(team)
    }

    const groups: Group[] = []
    for (let i = 0; i < data.totalGroups; i++) {
      const group = await db.createGroup(tournament.id, `Group ${String.fromCharCode(65 + i)}`)
      groups.push(group)
    }

    const tournaments = await db.getAllTournaments()
    return { tournament, teams, groups, matches: [], tournaments }
  })

export const renameTournamentServerFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { tournamentId: number; name: string }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()

    if (data.totalGroups < 2) {
      throw new Error('A minimum of 2 groups is required because the tournament always has a group stage.')
    }
    const tournament = await db.renameTournament(data.tournamentId, data.name)
    const tournaments = await db.getAllTournaments()
    return { tournament, tournaments }
  })

export const deleteTournamentServerFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { tournamentId: number }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()
    await db.deleteTournament(data.tournamentId)
    const tournaments = await db.getAllTournaments()
    return { tournaments }
  })

export const finishTournamentServerFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { tournamentId: number }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()
    await db.finishTournament(data.tournamentId)
    const tournament = await db.getTournament(data.tournamentId)
    const tournaments = await db.getAllTournaments()
    return { tournament, tournaments }
  })

export const assignNextTeamServerFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { tournamentId: number }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()
    const tournament = await db.getTournament(data.tournamentId)
    if (!tournament) return null

    const teams = await db.getTeamsByTournament(tournament.id)
    const groups = await db.getGroupsByTournament(tournament.id)
    const unassigned = teams.filter((t) => t.groupId === null)
    if (unassigned.length === 0) return { assigned: null, teams, groups }

    const distribution = calculateTeamDistribution(tournament.totalTeams, tournament.totalGroups)
    const currentCounts = groups.map(
      (group) => teams.filter((team) => team.groupId === group.id).length,
    )
    const groupIndex = getRandomGroupIndex(distribution, currentCounts)
    const selectedGroup = groups[groupIndex]
    const teamToAssign = unassigned[0]

    await db.assignTeamToGroup(teamToAssign.id, selectedGroup.id)

    const updatedTeams = teams.map((team) =>
      team.id === teamToAssign.id
        ? { ...team, groupId: selectedGroup.id, assignedAt: new Date() }
        : team,
    )
    const updatedGroups = groups.map((group) => ({
      ...group,
      teams: updatedTeams.filter((team) => team.groupId === group.id),
    }))

    return { assigned: { ...teamToAssign, groupId: selectedGroup.id }, teams: updatedTeams, groups: updatedGroups }
  })

export const generateMatchesServerFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { tournamentId: number }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()
    const tournament = await db.getTournament(data.tournamentId)
    if (!tournament) return { matches: [] }

    // Volleyball stops after group draw: no matches to generate
    if (tournament.sport === 'Volleyball') {
      return { matches: [] }
    }

    const groups = await db.getGroupsByTournament(data.tournamentId)
    const matches: Match[] = []

    for (const group of groups) {
      const groupTeamIds = group.teams.map((team) => team.id)
      if (groupTeamIds.length >= 2) {
        const groupMatches = await db.generateRoundRobinMatches(group.id, groupTeamIds, tournament.sport)
        matches.push(...groupMatches)
      }
    }

    return { matches }
  })

export const startFinalRoundServerFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { tournamentId: number }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()
    const tournament = await db.getTournament(data.tournamentId)
    if (!tournament || tournament.sport !== 'Football') return { matches: [] }

    const groups = await db.getGroupsByTournament(data.tournamentId)
    if (groups.length !== 2) {
      throw new Error('Final round requires exactly two groups (A and B).')
    }

    const [groupA, groupB] = groups
    const existing = await db.getMatchesByTournament(data.tournamentId)
    const hasKnockout = existing.some((m) => m.stage !== 'group')
    if (hasKnockout) return { matches: existing }

    const groupMatches = existing.filter((m) => m.stage === 'group')
    const allGroupsFinished = groupMatches.length > 0 && groupMatches.every((m) => m.status === 'completed')
    if (!allGroupsFinished) {
      throw new Error('Complete all group matches before starting the final round.')
    }

    const standingsA = computeGroupStandings(groupA, groupA.teams, existing)
    const standingsB = computeGroupStandings(groupB, groupB.teams, existing)

    if (standingsA.length !== standingsB.length) {
      throw new Error('Groups must have the same number of teams to start final round.')
    }

    const matches: Match[] = []

    // Semifinals: A1 vs B2 and B1 vs A2
    if (standingsA[0] && standingsB[1]) {
      matches.push(await db.createMatch(groupA.id, standingsA[0].teamId, standingsB[1].teamId, tournament.sport, 'semi'))
    }
    if (standingsB[0] && standingsA[1]) {
      matches.push(await db.createMatch(groupA.id, standingsB[0].teamId, standingsA[1].teamId, tournament.sport, 'semi'))
    }

    // Placement matches for remaining ranks (3rd and below). Index 2 == third place seeding, etc.
    for (let i = 2; i < standingsA.length; i++) {
      const teamA = standingsA[i]
      const teamB = standingsB[i]
      if (teamA && teamB) {
        matches.push(await db.createMatch(groupA.id, teamA.teamId, teamB.teamId, tournament.sport, 'placement'))
      }
    }

    // Final and third-place will be generated after semifinals conclude in updateMatchScoreServerFn

    return { matches: [...existing, ...matches] }
  })

export const updateMatchScoreServerFn = createServerFn({ method: 'POST' })
  .inputValidator((data: { matchId: number; periods: MatchPeriod[] }) => data)
  .handler(async ({ data }) => {
    const db = await ensureDb()
    const match = await db.getMatchById(data.matchId)
    if (!match) return null

    const merged = mergePeriods(match.details.periods, data.periods)
    const details = computeDetailsFromPeriods(merged, match.sport, { team1Id: match.team1Id, team2Id: match.team2Id })

    const knockoutStages: Match['stage'][] = ['semi', 'placement', 'third_place', 'final']
    if (knockoutStages.includes(match.stage) && details.summary.isDraw) {
      throw new Error('Knockout/placement matches cannot end in a draw. Please enter a winner.')
    }

    const status = isMatchComplete(details) ? 'completed' : 'in_progress'

    const updated = await db.updateMatchDetails(match.id, details, status)
    if (!updated) return null

    // If both semifinals are done, create final and third-place matches
    if (updated.stage === 'semi' && status === 'completed') {
      const tournamentId = await db.getTournamentIdByGroup(match.groupId)
      const knockoutMatches = await db.getMatchesByTournament(tournamentId)
      const semis = knockoutMatches.filter((m) => m.stage === 'semi' && m.status === 'completed')
      const hasFinal = knockoutMatches.some((m) => m.stage === 'final')
      const hasThird = knockoutMatches.some((m) => m.stage === 'third_place')

      if (semis.length === 2 && !(hasFinal && hasThird)) {
        const groups = await db.getGroupsByTournament((await db.getTournamentIdByGroup(match.groupId)))
        const hostGroupId = groups[0]?.id ?? match.groupId

        const semiSorted = semis.sort((a, b) => a.id - b.id)
        const winner1 = semiSorted[0].details.summary.winnerTeamId
        const winner2 = semiSorted[1].details.summary.winnerTeamId
        const loser1 = semiSorted[0].details.summary.winnerTeamId === semiSorted[0].team1Id ? semiSorted[0].team2Id : semiSorted[0].team1Id
        const loser2 = semiSorted[1].details.summary.winnerTeamId === semiSorted[1].team1Id ? semiSorted[1].team2Id : semiSorted[1].team1Id

        if (winner1 && winner2 && !hasFinal) {
          await db.createMatch(hostGroupId, winner1, winner2, match.sport, 'final')
        }
        if (loser1 && loser2 && !hasThird) {
          await db.createMatch(hostGroupId, loser1, loser2, match.sport, 'third_place')
        }
      }
    }

    return { match: updated }
  })

export const refreshTournamentsServerFn = createServerFn({ method: 'GET' }).handler(
  async () => {
    const db = await ensureDb()
    const tournaments = await db.getAllTournaments()
    return { tournaments }
  },
)
