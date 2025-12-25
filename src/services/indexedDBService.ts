import {
  Tournament,
  Team,
  Group,
  Match,
  Sport,
  SportRules,
  createDefaultRules,
} from '../models/types';

class IndexedDBService {
  private db: IDBDatabase | null = null;
  private dbName = 'TournamentDB';
  private version = 1;

  private withDefaultRules(tournament: any): Tournament {
    const sport: Sport = (tournament?.sport as Sport) || 'Volleyball';
    const baseRules = createDefaultRules(sport);
    const rules: SportRules = tournament?.rules
      ? ({ ...baseRules, ...(tournament.rules as Record<string, unknown>), sport } as SportRules)
      : baseRules;

    return {
      ...tournament,
      sport,
      rules,
      isFinished: tournament?.isFinished ?? false,
      createdAt: new Date(tournament.createdAt),
      updatedAt: new Date(tournament.updatedAt),
    };
  }

  async initialize(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
        resolve();
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        // Create object stores
        if (!db.objectStoreNames.contains('tournaments')) {
          db.createObjectStore('tournaments', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('teams')) {
          const teamStore = db.createObjectStore('teams', { keyPath: 'id', autoIncrement: true });
          teamStore.createIndex('tournamentId', 'tournamentId', { unique: false });
        }
        if (!db.objectStoreNames.contains('groups')) {
          const groupStore = db.createObjectStore('groups', { keyPath: 'id', autoIncrement: true });
          groupStore.createIndex('tournamentId', 'tournamentId', { unique: false });
        }
        if (!db.objectStoreNames.contains('matches')) {
          const matchStore = db.createObjectStore('matches', { keyPath: 'id', autoIncrement: true });
          matchStore.createIndex('groupId', 'groupId', { unique: false });
        }
      };
    });
  }

  // Tournament operations
  async createTournament(
    name: string,
    totalTeams: number,
    totalGroups: number,
    sport: Sport,
    rules: SportRules = createDefaultRules(sport)
  ): Promise<Tournament> {
    if (!this.db) throw new Error('Database not initialized');

    const now = new Date();
    const tournament = {
      name,
      sport,
      rules,
      totalTeams,
      totalGroups,
      isFinished: false,
      createdAt: now,
      updatedAt: now,
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['tournaments'], 'readwrite');
      const store = transaction.objectStore('tournaments');
      const request = store.add(tournament);

      request.onsuccess = () => {
        resolve({
          ...tournament,
          id: request.result as number,
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getTournament(id: number): Promise<Tournament | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['tournaments'], 'readonly');
      const store = transaction.objectStore('tournaments');
      const request = store.get(id);

      request.onsuccess = () => {
        const result = request.result;
        if (!result) {
          resolve(null);
          return;
        }
        resolve(this.withDefaultRules(result));
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getLatestTournament(): Promise<Tournament | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['tournaments'], 'readonly');
      const store = transaction.objectStore('tournaments');
      const request = store.openCursor(null, 'prev');

      request.onsuccess = () => {
        const cursor = request.result;
        if (cursor) {
          const result = cursor.value;
          resolve(this.withDefaultRules(result));
        } else {
          resolve(null);
        }
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getAllTournaments(): Promise<Tournament[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['tournaments'], 'readonly');
      const store = transaction.objectStore('tournaments');
      const request = store.getAll();

      request.onsuccess = () => {
        const tournaments = request.result.map((t: any) => this.withDefaultRules(t));
        // Sort by creation date, newest first
        tournaments.sort((a: Tournament, b: Tournament) =>
          b.createdAt.getTime() - a.createdAt.getTime()
        );
        resolve(tournaments);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async finishTournament(tournamentId: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['tournaments'], 'readwrite');
      const store = transaction.objectStore('tournaments');
      const getRequest = store.get(tournamentId);

      getRequest.onsuccess = () => {
        const tournament = getRequest.result;
        if (!tournament) {
          reject(new Error('Tournament not found'));
          return;
        }

        tournament.isFinished = true;
        tournament.updatedAt = new Date();

        const updateRequest = store.put(tournament);
        updateRequest.onsuccess = () => resolve();
        updateRequest.onerror = () => reject(updateRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async renameTournament(tournamentId: number, name: string): Promise<Tournament | null> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['tournaments'], 'readwrite');
      const store = transaction.objectStore('tournaments');
      const getRequest = store.get(tournamentId);

      getRequest.onsuccess = () => {
        const tournament = getRequest.result;
        if (!tournament) {
          resolve(null);
          return;
        }

        tournament.name = name;
        tournament.updatedAt = new Date();

        const updateRequest = store.put(tournament);
        updateRequest.onsuccess = () =>
          resolve(this.withDefaultRules(tournament));
        updateRequest.onerror = () => reject(updateRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  async deleteTournament(tournamentId: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    // Delete matches for all groups of this tournament
    const groups = await this.getGroupsByTournament(tournamentId);
    const groupIds = groups.map((g) => g.id);

    const deleteMatchesForGroup = (groupId: number) =>
      new Promise<void>((resolve, reject) => {
        const transaction = this.db!.transaction(['matches'], 'readwrite');
        const store = transaction.objectStore('matches');
        const index = store.index('groupId');
        const request = index.getAll(groupId);

        request.onsuccess = () => {
          const matches = request.result;
          matches.forEach((match: Match) => store.delete(match.id));
          resolve();
        };
        request.onerror = () => reject(request.error);
      });

    for (const gid of groupIds) {
      await deleteMatchesForGroup(gid);
    }

    // Delete teams
    await new Promise<void>((resolve, reject) => {
      const transaction = this.db!.transaction(['teams'], 'readwrite');
      const store = transaction.objectStore('teams');
      const index = store.index('tournamentId');
      const request = index.getAll(tournamentId);

      request.onsuccess = () => {
        const teams = request.result;
        teams.forEach((team: Team) => store.delete(team.id));
        resolve();
      };
      request.onerror = () => reject(request.error);
    });

    // Delete groups
    await new Promise<void>((resolve, reject) => {
      const transaction = this.db!.transaction(['groups'], 'readwrite');
      const store = transaction.objectStore('groups');
      const index = store.index('tournamentId');
      const request = index.getAll(tournamentId);

      request.onsuccess = () => {
        const groupsRes = request.result;
        groupsRes.forEach((group: Group) => store.delete(group.id));
        resolve();
      };
      request.onerror = () => reject(request.error);
    });

    // Delete tournament
    await new Promise<void>((resolve, reject) => {
      const transaction = this.db!.transaction(['tournaments'], 'readwrite');
      const store = transaction.objectStore('tournaments');
      const request = store.delete(tournamentId);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  // Team operations
  async createTeam(tournamentId: number, name: string): Promise<Team> {
    if (!this.db) throw new Error('Database not initialized');

    const team = {
      tournamentId,
      name,
      groupId: null,
      assignedAt: null,
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['teams'], 'readwrite');
      const store = transaction.objectStore('teams');
      const request = store.add(team);

      request.onsuccess = () => {
        resolve({
          ...team,
          id: request.result as number,
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getTeamsByTournament(tournamentId: number): Promise<Team[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['teams'], 'readonly');
      const store = transaction.objectStore('teams');
      const index = store.index('tournamentId');
      const request = index.getAll(tournamentId);

      request.onsuccess = () => {
        const teams = request.result.map((team: any) => ({
          ...team,
          assignedAt: team.assignedAt ? new Date(team.assignedAt) : null,
        }));
        resolve(teams);
      };
      request.onerror = () => reject(request.error);
    });
  }

  async assignTeamToGroup(teamId: number, groupId: number): Promise<void> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['teams'], 'readwrite');
      const store = transaction.objectStore('teams');
      const getRequest = store.get(teamId);

      getRequest.onsuccess = () => {
        const team = getRequest.result;
        if (!team) {
          reject(new Error('Team not found'));
          return;
        }

        team.groupId = groupId;
        team.assignedAt = new Date();

        const updateRequest = store.put(team);
        updateRequest.onsuccess = () => resolve();
        updateRequest.onerror = () => reject(updateRequest.error);
      };
      getRequest.onerror = () => reject(getRequest.error);
    });
  }

  // Group operations
  async createGroup(tournamentId: number, name: string): Promise<Group> {
    if (!this.db) throw new Error('Database not initialized');

    const group = {
      tournamentId,
      name,
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['groups'], 'readwrite');
      const store = transaction.objectStore('groups');
      const request = store.add(group);

      request.onsuccess = () => {
        resolve({
          ...group,
          id: request.result as number,
          teams: [],
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getGroupsByTournament(tournamentId: number): Promise<Group[]> {
    if (!this.db) throw new Error('Database not initialized');

    const groups = await new Promise<any[]>((resolve, reject) => {
      const transaction = this.db!.transaction(['groups'], 'readonly');
      const store = transaction.objectStore('groups');
      const index = store.index('tournamentId');
      const request = index.getAll(tournamentId);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });

    const teams = await this.getTeamsByTournament(tournamentId);

    return groups.map((group) => ({
      ...group,
      teams: teams.filter((team) => team.groupId === group.id),
    }));
  }

  // Match operations
  async createMatch(groupId: number, team1Id: number, team2Id: number): Promise<Match> {
    if (!this.db) throw new Error('Database not initialized');

    const match = {
      groupId,
      team1Id,
      team2Id,
      status: 'pending' as const,
    };

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['matches'], 'readwrite');
      const store = transaction.objectStore('matches');
      const request = store.add(match);

      request.onsuccess = () => {
        resolve({
          ...match,
          id: request.result as number,
        });
      };
      request.onerror = () => reject(request.error);
    });
  }

  async getMatchesByGroup(groupId: number): Promise<Match[]> {
    if (!this.db) throw new Error('Database not initialized');

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction(['matches'], 'readonly');
      const store = transaction.objectStore('matches');
      const index = store.index('groupId');
      const request = index.getAll(groupId);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async getMatchesByTournament(tournamentId: number): Promise<Match[]> {
    if (!this.db) throw new Error('Database not initialized');

    // Get all groups for this tournament
    const groups = await this.getGroupsByTournament(tournamentId);
    const groupIds = groups.map((g) => g.id);

    // Get all matches for these groups
    const allMatches = await Promise.all(
      groupIds.map((groupId) => this.getMatchesByGroup(groupId))
    );

    return allMatches.flat();
  }

  async generateRoundRobinMatches(groupId: number, teamIds: number[]): Promise<Match[]> {
    if (!this.db) throw new Error('Database not initialized');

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

export const indexedDBService = new IndexedDBService();
