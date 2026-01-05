using Microsoft.EntityFrameworkCore;
using TournamentEvo.Models;

namespace TournamentEvo.Data;

public class TournamentDbContext : DbContext
{
    public TournamentDbContext(DbContextOptions<TournamentDbContext> options) : base(options)
    {
    }

    public DbSet<Sport> Sports => Set<Sport>();
    public DbSet<Team> Teams => Set<Team>();
    public DbSet<Group> Groups => Set<Group>();
    public DbSet<Tournament> Tournaments => Set<Tournament>();
    public DbSet<Match> Matches => Set<Match>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        // Sport configuration
        modelBuilder.Entity<Sport>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(100);
            entity.Property(e => e.Type).HasConversion<string>();
        });

        // Tournament configuration
        modelBuilder.Entity<Tournament>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(200);
            entity.Property(e => e.Format).HasConversion<string>();
            entity.Property(e => e.Status).HasConversion<string>();
            entity.Property(e => e.Location).HasMaxLength(200);
            
            entity.HasOne(e => e.Sport)
                .WithMany(s => s.Tournaments)
                .HasForeignKey(e => e.SportId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // Group configuration
        modelBuilder.Entity<Group>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(10);
            
            entity.HasOne(e => e.Tournament)
                .WithMany(t => t.Groups)
                .HasForeignKey(e => e.TournamentId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // Team configuration (now belongs to a tournament)
        modelBuilder.Entity<Team>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Name).IsRequired().HasMaxLength(200);
            
            entity.HasOne(e => e.Tournament)
                .WithMany(t => t.Teams)
                .HasForeignKey(e => e.TournamentId)
                .OnDelete(DeleteBehavior.Cascade);
            
            entity.HasOne(e => e.Group)
                .WithMany(g => g.Teams)
                .HasForeignKey(e => e.GroupId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Match configuration
        modelBuilder.Entity<Match>(entity =>
        {
            entity.HasKey(e => e.Id);
            entity.Property(e => e.Status).HasConversion<string>();
            entity.Property(e => e.Venue).HasMaxLength(200);
            
            entity.HasOne(e => e.Tournament)
                .WithMany(t => t.Matches)
                .HasForeignKey(e => e.TournamentId)
                .OnDelete(DeleteBehavior.Cascade);
            
            entity.HasOne(e => e.HomeTeam)
                .WithMany(t => t.HomeMatches)
                .HasForeignKey(e => e.HomeTeamId)
                .OnDelete(DeleteBehavior.Restrict);
            
            entity.HasOne(e => e.AwayTeam)
                .WithMany(t => t.AwayMatches)
                .HasForeignKey(e => e.AwayTeamId)
                .OnDelete(DeleteBehavior.Restrict);
            
            entity.HasOne(e => e.WinnerTeam)
                .WithMany()
                .HasForeignKey(e => e.WinnerTeamId)
                .OnDelete(DeleteBehavior.Restrict);
            
            entity.HasOne(e => e.NextMatch)
                .WithMany()
                .HasForeignKey(e => e.NextMatchId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        // Seed initial sports
        modelBuilder.Entity<Sport>().HasData(
            new Sport { Id = 1, Name = "Volleyball", Type = SportType.Volleyball, Icon = "sports_volleyball" },
            new Sport { Id = 2, Name = "Football", Type = SportType.Football, Icon = "sports_soccer" }
        );
    }
}
