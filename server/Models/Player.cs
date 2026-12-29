namespace PlanCrick.Backend.Models;

public class Player
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public int ShirtNumber { get; set; }
    public string Role { get; set; } = string.Empty; // Batter, Bowler, All-rounder, Wicketkeeper
    public string BowlingStyle { get; set; } = string.Empty; // e.g. Right-arm fast
    public string Handedness { get; set; } = string.Empty; // Right or Left
    public string TeamName { get; set; } = "Team 1";
}
