using Microsoft.EntityFrameworkCore;
using TournamentEvo.Data;
using TournamentEvo.Models;

namespace TournamentEvo.Services;

public class TournamentService
{
    private readonly TournamentDbContext _context;

    public TournamentService(TournamentDbContext context)
    {
        _context = context;
    }

    public async Task<List<Sport>> GetAllSportsAsync()
    {
        return await _context.Sports.ToListAsync();
    }

    public async Task<List<Tournament>> GetAllTournamentsAsync()
    {
        return await _context.Tournaments
            .Include(t => t.Sport)
            .Include(t => t.Teams)
            .Include(t => t.Groups)
            .OrderByDescending(t => t.CreatedAt)
            .ToListAsync();
    }

    public async Task<Tournament?> GetTournamentByIdAsync(int id)
    {
        return await _context.Tournaments
            .Include(t => t.Sport)
            .Include(t => t.Teams)
                .ThenInclude(team => team.Group)
            .Include(t => t.Groups)
                .ThenInclude(g => g.Teams)
            .Include(t => t.Matches)
                .ThenInclude(m => m.HomeTeam)
            .Include(t => t.Matches)
                .ThenInclude(m => m.AwayTeam)
            .FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task<Tournament> CreateTournamentWithTeamsAsync(
        string name, 
        string? description, 
        int sportId, 
        string? location,
        DateTime? startDate,
        List<string> teamNames)
    {
        var sport = await _context.Sports.FindAsync(sportId);
        if (sport == null) throw new ArgumentException("Sport not found");

        var tournament = new Tournament
        {
            Name = name,
            Description = description,
            SportId = sportId,
            Location = location,
            StartDate = startDate,
            NumberOfTeams = teamNames.Count,
            Format = TournamentFormat.Groups,
            Status = TournamentStatus.Draft,
            CreatedAt = DateTime.UtcNow
        };

        _context.Tournaments.Add(tournament);
        await _context.SaveChangesAsync();

        // Create groups based on sport type
        int groupCount = sport.Type == SportType.Volleyball ? 4 : 2;
        var groupNames = new[] { "A", "B", "C", "D" };
        
        for (int i = 0; i < groupCount; i++)
        {
            var group = new Group
            {
                Name = groupNames[i],
                TournamentId = tournament.Id
            };
            _context.Groups.Add(group);
        }
        await _context.SaveChangesAsync();

        // Create teams
        foreach (var teamName in teamNames)
        {
            var team = new Team
            {
                Name = teamName,
                TournamentId = tournament.Id,
                CreatedAt = DateTime.UtcNow
            };
            _context.Teams.Add(team);
        }
        await _context.SaveChangesAsync();

        return await GetTournamentByIdAsync(tournament.Id) ?? tournament;
    }

    public async Task<Tournament> UpdateTournamentAsync(Tournament tournament)
    {
        _context.Tournaments.Update(tournament);
        await _context.SaveChangesAsync();
        return tournament;
    }

    public async Task DeleteTournamentAsync(int id)
    {
        var tournament = await _context.Tournaments.FindAsync(id);
        if (tournament != null)
        {
            _context.Tournaments.Remove(tournament);
            await _context.SaveChangesAsync();
        }
    }

    public async Task AssignTeamToGroupAsync(int teamId, int groupId)
    {
        var team = await _context.Teams.FindAsync(teamId);
        if (team != null)
        {
            team.GroupId = groupId;
            await _context.SaveChangesAsync();
        }
    }

    public async Task<bool> IsDraftCompleteAsync(int tournamentId)
    {
        var tournament = await GetTournamentByIdAsync(tournamentId);
        if (tournament == null) return false;
        
        return tournament.Teams.All(t => t.GroupId != null);
    }

    public async Task CompleteDraftAsync(int tournamentId)
    {
        var tournament = await _context.Tournaments.FindAsync(tournamentId);
        if (tournament != null)
        {
            tournament.Status = TournamentStatus.GroupStage;
            await _context.SaveChangesAsync();
        }
    }

    public async Task<List<Group>> GetTournamentGroupsAsync(int tournamentId)
    {
        return await _context.Groups
            .Include(g => g.Teams)
            .Where(g => g.TournamentId == tournamentId)
            .OrderBy(g => g.Name)
            .ToListAsync();
    }

    public async Task<List<Team>> GetUndraftedTeamsAsync(int tournamentId)
    {
        return await _context.Teams
            .Where(t => t.TournamentId == tournamentId && t.GroupId == null)
            .ToListAsync();
    }

    public async Task<Group?> GetRandomGroupForDraftAsync(int tournamentId)
    {
        var groups = await _context.Groups
            .Include(g => g.Teams)
            .Where(g => g.TournamentId == tournamentId)
            .ToListAsync();

        if (!groups.Any()) return null;

        // Find the minimum team count
        int minTeamCount = groups.Min(g => g.Teams.Count);
        
        // Filter to groups with minimum teams
        var eligibleGroups = groups.Where(g => g.Teams.Count == minTeamCount).ToList();
        
        // Return random from eligible
        var random = new Random();
        return eligibleGroups[random.Next(eligibleGroups.Count)];
    }

    public async Task GenerateGroupStageMatchesAsync(int tournamentId)
    {
        var tournament = await GetTournamentByIdAsync(tournamentId);
        if (tournament == null) throw new ArgumentException("Tournament not found");

        // Clear existing matches
        var existingMatches = await _context.Matches
            .Where(m => m.TournamentId == tournamentId)
            .ToListAsync();
        _context.Matches.RemoveRange(existingMatches);

        int matchNumber = 1;
        var matches = new List<Match>();

        // Generate round-robin matches within each group
        foreach (var group in tournament.Groups)
        {
            var teams = group.Teams.ToList();
            
            // Round-robin: each team plays every other team once
            for (int i = 0; i < teams.Count; i++)
            {
                for (int j = i + 1; j < teams.Count; j++)
                {
                    var match = new Match
                    {
                        TournamentId = tournamentId,
                        Round = 1, // Group stage round
                        MatchNumber = matchNumber++,
                        HomeTeamId = teams[i].Id,
                        AwayTeamId = teams[j].Id,
                        Status = MatchStatus.Scheduled
                    };
                    matches.Add(match);
                }
            }
        }

        _context.Matches.AddRange(matches);
        await _context.SaveChangesAsync();
    }
}
