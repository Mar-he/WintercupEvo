import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import {
  Tournament,
  Team,
  Group,
  Match,
  Sport,
  SportRules,
  createDefaultRules,
  MatchDetails,
} from '../models/types'
import { computeDetailsFromPeriods, createDefaultMatchDetails } from './matchRules'

class DatabaseService {
  private pool: Pool | null = null

  async initialize(): Promise<void> {
    if (this.pool) return

    const mysql = await import('mysql2/promise')

    const {
      MYSQL_HOST = 'localhost',
      MYSQL_PORT = '3306',
      MYSQL_USER = 'wintercup',
      MYSQL_PASSWORD = 'wintercup',
      MYSQL_DATABASE = 'wintercup',
    } = process.env

    this.pool = mysql.createPool({
      host: MYSQL_HOST,
      port: Number(MYSQL_PORT),
      user: MYSQL_USER,
      password: MYSQL_PASSWORD,
      database: MYSQL_DATABASE,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      timezone: 'Z',
    })

    await this.ensureSchema()
  }

  private async ensureSchema() {
    if (!this.pool) throw new Error('Database pool not initialized')

    await this.pool.execute(`
      CREATE TABLE IF NOT EXISTS tournaments (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        sport VARCHAR(50) NOT NULL,
        rules JSON NULL,
        totalTeams INT NOT NULL,
        totalGroups INT NOT NULL,
        isFinished BOOLEAN DEFAULT FALSE,
        createdAt DATETIME NOT NULL,
        updatedAt DATETIME NOT NULL
      ) ENGINE=InnoDB;
    `)

    await this.pool.execute(`
      CREATE TABLE IF NOT EXISTS \`groups\` (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournamentId INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        CONSTRAINT fk_groups_tournament FOREIGN KEY (tournamentId) REFERENCES tournaments(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `)

    await this.pool.execute(`
      CREATE TABLE IF NOT EXISTS teams (
        id INT AUTO_INCREMENT PRIMARY KEY,
        tournamentId INT NOT NULL,
        name VARCHAR(255) NOT NULL,
        groupId INT NULL,
        assignedAt DATETIME NULL,
        CONSTRAINT fk_teams_tournament FOREIGN KEY (tournamentId) REFERENCES tournaments(id) ON DELETE CASCADE,
        CONSTRAINT fk_teams_group FOREIGN KEY (groupId) REFERENCES \`groups\`(id) ON DELETE SET NULL
      ) ENGINE=InnoDB;
    `)

    await this.pool.execute(`
      CREATE TABLE IF NOT EXISTS matches (
        id INT AUTO_INCREMENT PRIMARY KEY,
        groupId INT NOT NULL,
        team1Id INT NOT NULL,
        team2Id INT NOT NULL,
        status VARCHAR(20) DEFAULT 'pending',
        details JSON NULL,
        stage VARCHAR(20) DEFAULT 'group',
        CONSTRAINT fk_matches_group FOREIGN KEY (groupId) REFERENCES \`groups\`(id) ON DELETE CASCADE,
        CONSTRAINT fk_matches_team1 FOREIGN KEY (team1Id) REFERENCES teams(id) ON DELETE CASCADE,
        CONSTRAINT fk_matches_team2 FOREIGN KEY (team2Id) REFERENCES teams(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `)

    // Ensure new columns exist when upgrading an existing database
    try {
      await this.pool.execute(`
        ALTER TABLE matches
        ADD COLUMN details JSON NULL
      `)
    } catch (err: any) {
      // MySQL < 8.0.29 has no "IF NOT EXISTS" for ADD COLUMN; ignore duplicate-column errors
      const code = err?.code || err?.errno
      if (code !== 'ER_DUP_FIELDNAME' && code !== 1060) {
        console.warn('EnsureSchema: could not add details column', err)
        throw err
      }
    }

    try {
      await this.pool.execute(`
        ALTER TABLE matches
        ADD COLUMN stage VARCHAR(20) NOT NULL DEFAULT 'group'
      `)
    } catch (err: any) {
      const code = err?.code || err?.errno
      if (code !== 'ER_DUP_FIELDNAME' && code !== 1060) {
        console.warn('EnsureSchema: could not add stage column', err)
        throw err
      }
    }
  }

  private parseMatchDetails(rawDetails: unknown, sport: Sport, teamIds: { team1Id: number; team2Id: number }): MatchDetails {
    if (!rawDetails) {
      return createDefaultMatchDetails(sport)
    }

    try {
      if (typeof rawDetails === 'string') {
        return computeDetailsFromPeriods(JSON.parse(rawDetails).periods ?? [], sport, teamIds)
      }
      if (typeof rawDetails === 'object') {
        const parsed = rawDetails as { periods?: unknown[] }
        return computeDetailsFromPeriods((parsed.periods as any[]) ?? [], sport, teamIds)
      }
      return createDefaultMatchDetails(sport)
    } catch (err) {
      console.warn('Failed to parse match details, using defaults', err)
      return createDefaultMatchDetails(sport)
    }
  }

  private normalizeMatch(row: any, sport: Sport): Match {
    const details = this.parseMatchDetails(row.details, sport, { team1Id: row.team1Id, team2Id: row.team2Id })

    return {
      id: row.id,
      groupId: row.groupId,
      team1Id: row.team1Id,
      team2Id: row.team2Id,
      status: row.status,
      sport,
      details,
      stage: (row.stage as Match['stage']) || 'group',
    }
  }

  private parseRules(rawRules: unknown, sport: Sport): SportRules {
    if (!rawRules) return createDefaultRules(sport)

    if (typeof rawRules === 'string') {
      try {
        const parsed = JSON.parse(rawRules)
        return { ...createDefaultRules(sport), ...parsed, sport } as SportRules
      } catch {
        return createDefaultRules(sport)
      }
    }

    if (typeof rawRules === 'object') {
      return { ...createDefaultRules(sport), ...(rawRules as Record<string, unknown>), sport } as SportRules
    }

    return createDefaultRules(sport)
  }

  private normalizeTournament(row: any): Tournament {
    const sport: Sport = (row?.sport as Sport) || 'Volleyball'
    const rules = this.parseRules(row?.rules, sport)

    return {
      id: row.id,
      name: row.name,
      sport,
      rules,
      totalTeams: row.totalTeams,
      totalGroups: row.totalGroups,
      isFinished: Boolean(row.isFinished),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
    }
  }

  private async queryRows<T extends RowDataPacket[]>(sql: string, params: unknown[] = []) {
    if (!this.pool) throw new Error('Database pool not initialized')
    const [rows] = await this.pool.execute<T>(sql, params)
    return rows
  }

  private async execute(sql: string, params: unknown[] = []) {
    if (!this.pool) throw new Error('Database pool not initialized')
    const [result] = await this.pool.execute<ResultSetHeader>(sql, params)
    return result
  }

  // Tournament operations
  async createTournament(
    name: string,
    totalTeams: number,
    totalGroups: number,
    sport: Sport,
    rules: SportRules = createDefaultRules(sport),
  ): Promise<Tournament> {
    const now = new Date()

    const result = await this.execute(
      `INSERT INTO tournaments (name, sport, rules, totalTeams, totalGroups, isFinished, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [name, sport, JSON.stringify(rules), totalTeams, totalGroups, now, now],
    )

    return this.normalizeTournament({
      id: result.insertId,
      name,
      sport,
      rules: JSON.stringify(rules),
      totalTeams,
      totalGroups,
      isFinished: 0,
      createdAt: now,
      updatedAt: now,
    })
  }

  async getTournament(id: number): Promise<Tournament | null> {
    const rows = await this.queryRows<RowDataPacket[]>(`SELECT * FROM tournaments WHERE id = ?`, [id])
    if (!rows[0]) return null
    return this.normalizeTournament(rows[0])
  }

  async getLatestTournament(): Promise<Tournament | null> {
    const rows = await this.queryRows<RowDataPacket[]>(`SELECT * FROM tournaments ORDER BY id DESC LIMIT 1`)
    if (!rows[0]) return null
    return this.normalizeTournament(rows[0])
  }

  async getAllTournaments(): Promise<Tournament[]> {
    const rows = await this.queryRows<RowDataPacket[]>(`SELECT * FROM tournaments ORDER BY createdAt DESC`)
    return rows.map((row) => this.normalizeTournament(row))
  }

  async finishTournament(tournamentId: number): Promise<void> {
    const now = new Date()
    await this.execute(`UPDATE tournaments SET isFinished = 1, updatedAt = ? WHERE id = ?`, [now, tournamentId])
  }

  async renameTournament(tournamentId: number, name: string): Promise<Tournament | null> {
    const now = new Date()
    await this.execute(`UPDATE tournaments SET name = ?, updatedAt = ? WHERE id = ?`, [name, now, tournamentId])
    return this.getTournament(tournamentId)
  }

  async deleteTournament(tournamentId: number): Promise<void> {
    await this.execute(`DELETE FROM tournaments WHERE id = ?`, [tournamentId])
  }

  // Team operations
  async createTeam(tournamentId: number, name: string): Promise<Team> {
    const result = await this.execute(
      `INSERT INTO teams (tournamentId, name, groupId, assignedAt) VALUES (?, ?, NULL, NULL)`,
      [tournamentId, name],
    )

    return {
      id: result.insertId,
      tournamentId,
      name,
      groupId: null,
      assignedAt: null,
    }
  }

  async getTeamsByTournament(tournamentId: number): Promise<Team[]> {
    const rows = await this.queryRows<RowDataPacket[]>(`SELECT * FROM teams WHERE tournamentId = ?`, [tournamentId])
    return rows.map((row: any) => ({
      id: row.id,
      tournamentId: row.tournamentId,
      name: row.name,
      groupId: row.groupId ?? null,
      assignedAt: row.assignedAt ? new Date(row.assignedAt) : null,
    }))
  }

  async assignTeamToGroup(teamId: number, groupId: number): Promise<void> {
    const now = new Date()
    await this.execute(`UPDATE teams SET groupId = ?, assignedAt = ? WHERE id = ?`, [groupId, now, teamId])
  }

  // Group operations
  async createGroup(tournamentId: number, name: string): Promise<Group> {
    const result = await this.execute(
      `INSERT INTO \`groups\` (tournamentId, name) VALUES (?, ?)`,
      [tournamentId, name],
    )

    return {
      id: result.insertId,
      tournamentId,
      name,
      teams: [],
    }
  }

  async getGroupsByTournament(tournamentId: number): Promise<Group[]> {
    const groups = await this.queryRows<RowDataPacket[]>(
      `SELECT id, tournamentId, name FROM \`groups\` WHERE tournamentId = ?`,
      [tournamentId],
    )
    const teams = await this.getTeamsByTournament(tournamentId)

    return groups.map((group: any) => ({
      id: group.id,
      tournamentId: group.tournamentId,
      name: group.name,
      teams: teams.filter((team) => team.groupId === group.id),
    }))
  }

  // Match operations
  async createMatch(groupId: number, team1Id: number, team2Id: number, sport: Sport, stage: Match['stage'] = 'group'): Promise<Match> {
    const details = createDefaultMatchDetails(sport)

    const result = await this.execute(
      `INSERT INTO matches (groupId, team1Id, team2Id, status, details, stage) VALUES (?, ?, ?, 'pending', ?, ?)`
      ,
      [groupId, team1Id, team2Id, JSON.stringify(details), stage],
    )

    return this.normalizeMatch({
      id: result.insertId,
      groupId,
      team1Id,
      team2Id,
      status: 'pending',
      details,
      stage,
    }, sport)
  }

  async getMatchById(matchId: number): Promise<Match | null> {
    const rows = await this.queryRows<RowDataPacket[]>(
      `SELECT m.*, t.sport FROM matches m
       INNER JOIN \`groups\` g ON m.groupId = g.id
       INNER JOIN tournaments t ON g.tournamentId = t.id
       WHERE m.id = ?`,
      [matchId],
    )

    if (!rows[0]) return null
    const row = rows[0]
    return this.normalizeMatch(row, row.sport as Sport)
  }

  async getMatchesByGroup(groupId: number): Promise<Match[]> {
    const rows = await this.queryRows<RowDataPacket[]>(
      `SELECT m.*, t.sport FROM matches m
       INNER JOIN \`groups\` g ON m.groupId = g.id
       INNER JOIN tournaments t ON g.tournamentId = t.id
       WHERE m.groupId = ?`,
      [groupId],
    )
    return rows.map((row: any) => this.normalizeMatch(row, row.sport as Sport))
  }

  async getMatchesByTournament(tournamentId: number): Promise<Match[]> {
    const rows = await this.queryRows<RowDataPacket[]>(
      `SELECT m.*, t.sport FROM matches m
       INNER JOIN \`groups\` g ON m.groupId = g.id
       INNER JOIN tournaments t ON g.tournamentId = t.id
       WHERE g.tournamentId = ?`,
      [tournamentId],
    )

    return rows.map((row: any) => this.normalizeMatch(row, row.sport as Sport))
  }

  async getTournamentIdByGroup(groupId: number): Promise<number> {
    const rows = await this.queryRows<RowDataPacket[]>(
      `SELECT tournamentId FROM \`groups\` WHERE id = ?`,
      [groupId],
    )
    if (!rows[0]) throw new Error('Group not found')
    return rows[0].tournamentId as number
  }

  async updateMatchDetails(matchId: number, details: MatchDetails, status: Match['status']): Promise<Match | null> {
    await this.execute(`UPDATE matches SET details = ?, status = ? WHERE id = ?`, [JSON.stringify(details), status, matchId])
    return this.getMatchById(matchId)
  }

  // Generate round-robin matches for a group
  async generateRoundRobinMatches(groupId: number, teamIds: number[], sport: Sport): Promise<Match[]> {
    const matches: Match[] = []

    for (let i = 0; i < teamIds.length; i++) {
      for (let j = i + 1; j < teamIds.length; j++) {
        const match = await this.createMatch(groupId, teamIds[i], teamIds[j], sport)
        matches.push(match)
      }
    }

    return matches
  }

  async close() {
    if (this.pool) {
      await this.pool.end()
      this.pool = null
    }
  }
}

export const dbService = new DatabaseService()
