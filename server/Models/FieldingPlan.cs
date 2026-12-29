namespace PlanCrick.Backend.Models;

/// <summary>One match plan. It holds a separate field for every phase of the innings.</summary>
public class FieldingPlan
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Format { get; set; } = "T20"; // T20, ODI, 8Over
    public string BatterHand { get; set; } = "R"; // R or L
    public List<string> PhaseNotes { get; set; } = new(); // One note per phase
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public List<PlayerPosition> Positions { get; set; } = new();
}

/// <summary>
/// Where one player stands in one phase. X and Y are metres from the middle of the pitch,
/// for a right-handed batter at the top of the field, so the off side is negative X.
/// </summary>
public class PlayerPosition
{
    public int Id { get; set; }
    public int FieldingPlanId { get; set; }
    public int PlayerId { get; set; }
    public int Phase { get; set; }
    public int Slot { get; set; } // Order in the XI
    public string Role { get; set; } = string.Empty; // bowler, keeper or empty
    public double X { get; set; }
    public double Y { get; set; }
}
