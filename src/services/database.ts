import { Tournament, Team, Group, Match } from '../models/types';

// Check if we're in a browser environment
const isBrowser = typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';

// SQLite implementation (for Electron)
let Database: any;
let path: any;

if (!isBrowser) {
  try {
    Database = require('better-sqlite3');
    path = require('path');
  } catch (e) {
    // Module not available in browser
  }
}

class DatabaseService {
  private db: any = null;
  private isIndexedDB: boolean = isBrowser;

  async initialize(dbPath?: string): Promise<void> {
    if (this.isIndexedDB) {
      // Use IndexedDB for browser
      const { indexedDBService } = await import('./indexedDBService');
      this.db = indexedDBService;
      await this.db.initialize();
    } else {
      // Use SQLite for Electron
      const defaultPath = path.join(process.cwd(), 'tournament.db');
      this.db = new Database(dbPath || defaultPath);
      this.createTables();
    }
  }

  private createTables() {
    if (this.isIndexedDB || !this.db) return; // IndexedDB creates tables in initialize

    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tournaments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        totalTeams INTEGER NOT NULL,
        totalGroups INTEGER NOT NULL,
        createdAt TEXT NOT NULL,
        updatedAt TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS teams (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tournamentId INTEGER NOT NULL,
        name TEXT NOT NULL,
        groupId INTEGER,
        assignedAt TEXT,
        FOREIGN KEY (tournamentId) REFERENCES tournaments(id) ON DELETE CASCADE,
        FOREIGN KEY (groupId) REFERENCES groups(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS groups (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tournamentId INTEGER NOT NULL,
        name TEXT NOT NULL,
        FOREIGN KEY (tournamentId) REFERENCES tournaments(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS matches (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        groupId INTEGER NOT NULL,
        team1Id INTEGER NOT NULL,
        team2Id INTEGER NOT NULL,
        status TEXT DEFAULT 'pending',
        FOREIGN KEY (groupId) REFERENCES groups(id) ON DELETE CASCADE,
        FOREIGN KEY (team1Id) REFERENCES teams(id) ON DELETE CASCADE,
        FOREIGN KEY (team2Id) REFERENCES teams(id) ON DELETE CASCADE
      );
    `);
  }

  // Tournament operations
  async createTournament(name: string, totalTeams: number, totalGroups: number): Promise<Tournament> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.createTournament(name, totalTeams, totalGroups);
    }

    const now = new Date().toISOString();
    const result = this.db.prepare(`
      INSERT INTO tournaments (name, totalTeams, totalGroups, isFinished, createdAt, updatedAt)
      VALUES (?, ?, ?, 0, ?, ?)
    `).run(name, totalTeams, totalGroups, now, now);

    return {
      id: result.lastInsertRowid as number,
      name,
      totalTeams,
      totalGroups,
      isFinished: false,
      createdAt: new Date(now),
      updatedAt: new Date(now),
    };
  }

  async getTournament(id: number): Promise<Tournament | null> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.getTournament(id);
    }

    const row = this.db.prepare('SELECT * FROM tournaments WHERE id = ?').get(id) as any;
    if (!row) return null;

    return {
      ...row,
      isFinished: Boolean(row.isFinished),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
    };
  }

  async getLatestTournament(): Promise<Tournament | null> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.getLatestTournament();
    }

    const row = this.db.prepare('SELECT * FROM tournaments ORDER BY id DESC LIMIT 1').get() as any;
    if (!row) return null;

    return {
      ...row,
      isFinished: Boolean(row.isFinished),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
    };
  }

  async getAllTournaments(): Promise<Tournament[]> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.getAllTournaments();
    }

    const rows = this.db.prepare('SELECT * FROM tournaments ORDER BY createdAt DESC').all() as any[];
    return rows.map(row => ({
      ...row,
      isFinished: Boolean(row.isFinished),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
    }));
  }

  async finishTournament(tournamentId: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.finishTournament(tournamentId);
    }

    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE tournaments SET isFinished = 1, updatedAt = ? WHERE id = ?
    `).run(now, tournamentId);
  }

  async renameTournament(tournamentId: number, name: string): Promise<Tournament | null> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.renameTournament(tournamentId, name);
    }

    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE tournaments SET name = ?, updatedAt = ? WHERE id = ?
    `).run(name, now, tournamentId);

    return this.getTournament(tournamentId);
  }

  async deleteTournament(tournamentId: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.deleteTournament(tournamentId);
    }

    this.db.prepare('DELETE FROM tournaments WHERE id = ?').run(tournamentId);
  }

  // Team operations
  async createTeam(tournamentId: number, name: string): Promise<Team> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.createTeam(tournamentId, name);
    }

    const result = this.db.prepare(`
      INSERT INTO teams (tournamentId, name, groupId, assignedAt)
      VALUES (?, ?, NULL, NULL)
    `).run(tournamentId, name);

    return {
      id: result.lastInsertRowid as number,
      tournamentId,
      name,
      groupId: null,
      assignedAt: null,
    };
  }

  async getTeamsByTournament(tournamentId: number): Promise<Team[]> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.getTeamsByTournament(tournamentId);
    }

    const rows = this.db.prepare('SELECT * FROM teams WHERE tournamentId = ?').all(tournamentId) as any[];

    return rows.map(row => ({
      ...row,
      assignedAt: row.assignedAt ? new Date(row.assignedAt) : null,
    }));
  }

  async assignTeamToGroup(teamId: number, groupId: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.assignTeamToGroup(teamId, groupId);
    }

    const now = new Date().toISOString();
    this.db.prepare(`
      UPDATE teams SET groupId = ?, assignedAt = ? WHERE id = ?
    `).run(groupId, now, teamId);
  }

  // Group operations
  async createGroup(tournamentId: number, name: string): Promise<Group> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.createGroup(tournamentId, name);
    }

    const result = this.db.prepare(`
      INSERT INTO groups (tournamentId, name)
      VALUES (?, ?)
    `).run(tournamentId, name);

    return {
      id: result.lastInsertRowid as number,
      tournamentId,
      name,
      teams: [],
    };
  }

  async getGroupsByTournament(tournamentId: number): Promise<Group[]> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.getGroupsByTournament(tournamentId);
    }

    const groups = this.db.prepare('SELECT * FROM groups WHERE tournamentId = ?').all(tournamentId) as any[];
    const teams = await this.getTeamsByTournament(tournamentId);

    return groups.map(group => ({
      ...group,
      teams: teams.filter(team => team.groupId === group.id),
    }));
  }

  // Match operations
  async createMatch(groupId: number, team1Id: number, team2Id: number): Promise<Match> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.createMatch(groupId, team1Id, team2Id);
    }

    const result = this.db.prepare(`
      INSERT INTO matches (groupId, team1Id, team2Id, status)
      VALUES (?, ?, ?, 'pending')
    `).run(groupId, team1Id, team2Id);

    return {
      id: result.lastInsertRowid as number,
      groupId,
      team1Id,
      team2Id,
      status: 'pending',
    };
  }

  async getMatchesByGroup(groupId: number): Promise<Match[]> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.getMatchesByGroup(groupId);
    }

    return this.db.prepare('SELECT * FROM matches WHERE groupId = ?').all(groupId) as Match[];
  }

  async getMatchesByTournament(tournamentId: number): Promise<Match[]> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.getMatchesByTournament(tournamentId);
    }

    return this.db.prepare(`
      SELECT m.* FROM matches m
      INNER JOIN groups g ON m.groupId = g.id
      WHERE g.tournamentId = ?
    `).all(tournamentId) as Match[];
  }

  // Generate round-robin matches for a group
  async generateRoundRobinMatches(groupId: number, teamIds: number[]): Promise<Match[]> {
    if (!this.db) throw new Error('Database not initialized');

    if (this.isIndexedDB) {
      return this.db.generateRoundRobinMatches(groupId, teamIds);
    }

    const matches: Match[] = [];

    for (let i = 0; i < teamIds.length; i++) {
      for (let j = i + 1; j < teamIds.length; j++) {
        const match = await this.createMatch(groupId, teamIds[i], teamIds[j]);
        matches.push(match);
      }
    }

    return matches;
  }

  close() {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}

export const dbService = new DatabaseService();
