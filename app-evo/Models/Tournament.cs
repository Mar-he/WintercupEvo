namespace TournamentEvo.Models;

public enum TournamentFormat
{
    Groups,
    Bracket,
    Swiss,
    RoundRobin
}

public enum TournamentStatus
{
    Setup,          // Defining team names
    Draft,          // Drafting teams into groups
    GroupStage,     // Playing group stage matches
    Knockout,       // Playing knockout stage
    Completed,
    Cancelled
}

public class Tournament
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public TournamentFormat Format { get; set; } = TournamentFormat.Groups;
    public TournamentStatus Status { get; set; } = TournamentStatus.Setup;
    public DateTime? StartDate { get; set; }
    public DateTime? EndDate { get; set; }
    public string? Location { get; set; }
    public int NumberOfTeams { get; set; } = 8;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Foreign keys
    public int SportId { get; set; }
    
    // Navigation properties
    public Sport Sport { get; set; } = null!;
    public ICollection<Team> Teams { get; set; } = new List<Team>();
    public ICollection<Group> Groups { get; set; } = new List<Group>();
    public ICollection<Match> Matches { get; set; } = new List<Match>();
    
    // Helper to get group count based on sport
    public int GetGroupCount() => Sport?.Type switch
    {
        SportType.Volleyball => 4,
        SportType.Football => 2,
        _ => 2
    };
}
