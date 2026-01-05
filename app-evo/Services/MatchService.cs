using Microsoft.EntityFrameworkCore;
using TournamentEvo.Data;
using TournamentEvo.Models;

namespace TournamentEvo.Services;

public class MatchService
{
    private readonly TournamentDbContext _context;

    public MatchService(TournamentDbContext context)
    {
        _context = context;
    }

    public async Task<List<Match>> GetMatchesByTournamentAsync(int tournamentId)
    {
        return await _context.Matches
            .Include(m => m.HomeTeam)
            .Include(m => m.AwayTeam)
            .Include(m => m.WinnerTeam)
            .Include(m => m.Tournament)
            .Where(m => m.TournamentId == tournamentId)
            .OrderBy(m => m.Round)
            .ThenBy(m => m.MatchNumber)
            .ToListAsync();
    }

    public async Task<Match?> GetMatchByIdAsync(int id)
    {
        return await _context.Matches
            .Include(m => m.HomeTeam)
            .Include(m => m.AwayTeam)
            .Include(m => m.WinnerTeam)
            .Include(m => m.Tournament)
                .ThenInclude(t => t.Sport)
            .FirstOrDefaultAsync(m => m.Id == id);
    }

    public async Task<Match> UpdateMatchAsync(Match match)
    {
        _context.Matches.Update(match);
        await _context.SaveChangesAsync();
        return match;
    }

    public async Task RecordMatchResultAsync(int matchId, int homeScore, int awayScore, string? setScores = null)
    {
        var match = await _context.Matches
            .Include(m => m.Tournament)
            .FirstOrDefaultAsync(m => m.Id == matchId);
        
        if (match == null) throw new ArgumentException("Match not found");

        match.HomeScore = homeScore;
        match.AwayScore = awayScore;
        match.SetScores = setScores;
        match.Status = MatchStatus.Completed;
        match.CompletedAt = DateTime.UtcNow;

        // Determine winner
        if (homeScore > awayScore)
        {
            match.WinnerTeamId = match.HomeTeamId;
        }
        else if (awayScore > homeScore)
        {
            match.WinnerTeamId = match.AwayTeamId;
        }

        await _context.SaveChangesAsync();

        // Advance winner to next match if bracket tournament
        if (match.NextMatchId.HasValue && match.WinnerTeamId.HasValue)
        {
            await AdvanceWinnerAsync(match);
        }

        // Check if tournament is complete
        await CheckTournamentCompletionAsync(match.TournamentId);
    }

    private async Task AdvanceWinnerAsync(Match completedMatch)
    {
        if (!completedMatch.NextMatchId.HasValue || !completedMatch.WinnerTeamId.HasValue) return;

        var nextMatch = await _context.Matches.FindAsync(completedMatch.NextMatchId.Value);
        if (nextMatch == null) return;

        if (completedMatch.IsHomeTeamFromNextMatch)
        {
            nextMatch.HomeTeamId = completedMatch.WinnerTeamId;
        }
        else
        {
            nextMatch.AwayTeamId = completedMatch.WinnerTeamId;
        }

        await _context.SaveChangesAsync();
    }

    private async Task CheckTournamentCompletionAsync(int tournamentId)
    {
        var allMatches = await _context.Matches
            .Where(m => m.TournamentId == tournamentId)
            .ToListAsync();

        if (allMatches.All(m => m.Status == MatchStatus.Completed))
        {
            var tournament = await _context.Tournaments.FindAsync(tournamentId);
            if (tournament != null && tournament.Status != TournamentStatus.Completed)
            {
                tournament.Status = TournamentStatus.Completed;
                tournament.EndDate = DateTime.UtcNow;
                await _context.SaveChangesAsync();
            }
        }
    }

    public async Task StartMatchAsync(int matchId)
    {
        var match = await _context.Matches.FindAsync(matchId);
        if (match == null) throw new ArgumentException("Match not found");

        match.Status = MatchStatus.InProgress;
        match.StartedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();
    }

    public async Task ScheduleMatchAsync(int matchId, DateTime scheduledAt, string? venue = null)
    {
        var match = await _context.Matches.FindAsync(matchId);
        if (match == null) throw new ArgumentException("Match not found");

        match.ScheduledAt = scheduledAt;
        match.Venue = venue;
        await _context.SaveChangesAsync();
    }

    public async Task<List<Match>> GetUpcomingMatchesAsync(int? sportId = null, int limit = 10)
    {
        var query = _context.Matches
            .Include(m => m.HomeTeam)
            .Include(m => m.AwayTeam)
            .Include(m => m.Tournament)
                .ThenInclude(t => t.Sport)
            .Where(m => m.Status == MatchStatus.Scheduled && m.ScheduledAt != null)
            .OrderBy(m => m.ScheduledAt);

        if (sportId.HasValue)
        {
            query = (IOrderedQueryable<Match>)query.Where(m => m.Tournament.SportId == sportId.Value);
        }

        return await query.Take(limit).ToListAsync();
    }

    public async Task<List<Match>> GetRecentResultsAsync(int? sportId = null, int limit = 10)
    {
        var query = _context.Matches
            .Include(m => m.HomeTeam)
            .Include(m => m.AwayTeam)
            .Include(m => m.WinnerTeam)
            .Include(m => m.Tournament)
                .ThenInclude(t => t.Sport)
            .Where(m => m.Status == MatchStatus.Completed)
            .OrderByDescending(m => m.CompletedAt);

        if (sportId.HasValue)
        {
            query = (IOrderedQueryable<Match>)query.Where(m => m.Tournament.SportId == sportId.Value);
        }

        return await query.Take(limit).ToListAsync();
    }
}
