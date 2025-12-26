import type { Pool, ResultSetHeader, RowDataPacket } from 'mysql2/promise'
import {
  Tournament,
  Team,
  Group,
  Match,
  Sport,
  SportRules,
  createDefaultRules,
} from '../models/types'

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
        CONSTRAINT fk_matches_group FOREIGN KEY (groupId) REFERENCES \`groups\`(id) ON DELETE CASCADE,
        CONSTRAINT fk_matches_team1 FOREIGN KEY (team1Id) REFERENCES teams(id) ON DELETE CASCADE,
        CONSTRAINT fk_matches_team2 FOREIGN KEY (team2Id) REFERENCES teams(id) ON DELETE CASCADE
      ) ENGINE=InnoDB;
    `)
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
  async createMatch(groupId: number, team1Id: number, team2Id: number): Promise<Match> {
    const result = await this.execute(
      `INSERT INTO matches (groupId, team1Id, team2Id, status) VALUES (?, ?, ?, 'pending')`,
      [groupId, team1Id, team2Id],
    )

    return {
      id: result.insertId,
      groupId,
      team1Id,
      team2Id,
      status: 'pending',
    }
  }

  async getMatchesByGroup(groupId: number): Promise<Match[]> {
    const rows = await this.queryRows<RowDataPacket[]>(`SELECT * FROM matches WHERE groupId = ?`, [groupId])
    return rows.map((row: any) => ({
      id: row.id,
      groupId: row.groupId,
      team1Id: row.team1Id,
      team2Id: row.team2Id,
      status: row.status,
    }))
  }

  async getMatchesByTournament(tournamentId: number): Promise<Match[]> {
    const rows = await this.queryRows<RowDataPacket[]>(
      `SELECT m.* FROM matches m
       INNER JOIN \`groups\` g ON m.groupId = g.id
       WHERE g.tournamentId = ?`,
      [tournamentId],
    )

    return rows.map((row: any) => ({
      id: row.id,
      groupId: row.groupId,
      team1Id: row.team1Id,
      team2Id: row.team2Id,
      status: row.status,
    }))
  }

  // Generate round-robin matches for a group
  async generateRoundRobinMatches(groupId: number, teamIds: number[]): Promise<Match[]> {
    const matches: Match[] = []

    for (let i = 0; i < teamIds.length; i++) {
      for (let j = i + 1; j < teamIds.length; j++) {
        const match = await this.createMatch(groupId, teamIds[i], teamIds[j])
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
