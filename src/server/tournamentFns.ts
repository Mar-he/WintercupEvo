import { createServerFn } from '@tanstack/react-start'
import { ensureDb } from './db'
import type { Team, Group, Match, Sport } from '../models/types'
import { calculateTeamDistribution, getRandomGroupIndex } from '../services/teamDistribution'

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
    const groups = await db.getGroupsByTournament(data.tournamentId)
    const matches: Match[] = []

    for (const group of groups) {
      const groupTeamIds = group.teams.map((team) => team.id)
      if (groupTeamIds.length >= 2) {
        const groupMatches = await db.generateRoundRobinMatches(group.id, groupTeamIds)
        matches.push(...groupMatches)
      }
    }

    return { matches }
  })

export const refreshTournamentsServerFn = createServerFn({ method: 'GET' }).handler(
  async () => {
    const db = await ensureDb()
    const tournaments = await db.getAllTournaments()
    return { tournaments }
  },
)
