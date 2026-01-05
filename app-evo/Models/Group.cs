namespace TournamentEvo.Models;

public class Group
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty; // "A", "B", "C", "D"
    public int TournamentId { get; set; }
    
    // Navigation properties
    public Tournament Tournament { get; set; } = null!;
    public ICollection<Team> Teams { get; set; } = new List<Team>();
}
