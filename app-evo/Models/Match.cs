namespace TournamentEvo.Models;

public enum MatchStatus
{
    Scheduled,
    InProgress,
    Completed,
    Postponed,
    Cancelled
}

public class Match
{
    public int Id { get; set; }
    public int? Round { get; set; }
    public int? MatchNumber { get; set; }
    public DateTime? ScheduledAt { get; set; }
    public DateTime? StartedAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public string? Venue { get; set; }
    public MatchStatus Status { get; set; } = MatchStatus.Scheduled;
    
    // Scores
    public int? HomeScore { get; set; }
    public int? AwayScore { get; set; }
    
    // For volleyball: set scores (e.g., "25-23,25-21,25-19")
    public string? SetScores { get; set; }
    
    // Foreign keys
    public int TournamentId { get; set; }
    public int? HomeTeamId { get; set; }
    public int? AwayTeamId { get; set; }
    public int? WinnerTeamId { get; set; }
    
    // For bracket tournaments
    public int? NextMatchId { get; set; }
    public bool IsHomeTeamFromNextMatch { get; set; }
    
    // Navigation properties
    public Tournament Tournament { get; set; } = null!;
    public Team? HomeTeam { get; set; }
    public Team? AwayTeam { get; set; }
    public Team? WinnerTeam { get; set; }
    public Match? NextMatch { get; set; }
    
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
