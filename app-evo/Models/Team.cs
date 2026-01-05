namespace TournamentEvo.Models;

public class Team
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    
    // Foreign keys
    public int TournamentId { get; set; }
    public int? GroupId { get; set; }
    
    // Navigation properties
    public Tournament Tournament { get; set; } = null!;
    public Group? Group { get; set; }
    public ICollection<Match> HomeMatches { get; set; } = new List<Match>();
    public ICollection<Match> AwayMatches { get; set; } = new List<Match>();
}
