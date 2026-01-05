namespace TournamentEvo.Models;

public enum SportType
{
    Volleyball,
    Football
}

public class Sport
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public SportType Type { get; set; }
    public string Icon { get; set; } = string.Empty;
    
    // Navigation properties
    public ICollection<Tournament> Tournaments { get; set; } = new List<Tournament>();
}
