using Microsoft.EntityFrameworkCore;
using PlanCrick.Backend.Data;
using PlanCrick.Backend.Models;

namespace PlanCrick.Backend.Api;

public record PlayerInput(string? Name, int ShirtNumber, string? Role, string? BowlingStyle, string? Handedness, string? TeamName)
{
    private static readonly string[] Roles = ["Batter", "Bowler", "All-rounder", "Wicketkeeper"];

    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(Name) || Name.Trim().Length > 40) errors["name"] = ["Enter a name of up to 40 characters."];
        if (ShirtNumber is < 0 or > 999) errors["shirtNumber"] = ["Use a shirt number from 0 to 999."];
        if (!Roles.Contains(Role)) errors["role"] = ["Choose Batter, Bowler, All-rounder or Wicketkeeper."];
        if ((BowlingStyle?.Length ?? 0) > 40) errors["bowlingStyle"] = ["Use up to 40 characters."];
        if (Handedness is not (null or "Right" or "Left")) errors["handedness"] = ["Choose Right or Left."];
        if ((TeamName?.Length ?? 0) > 40) errors["teamName"] = ["Use up to 40 characters."];
        return errors;
    }

    public void CopyTo(Player player)
    {
        player.Name = Name!.Trim();
        player.ShirtNumber = ShirtNumber;
        player.Role = Role!;
        player.BowlingStyle = BowlingStyle?.Trim() ?? "";
        player.Handedness = Handedness ?? "Right";
        player.TeamName = string.IsNullOrWhiteSpace(TeamName) ? "Team 1" : TeamName.Trim();
    }
}

public static class PlayerEndpoints
{
    public static void MapPlayers(this RouteGroupBuilder api)
    {
        var players = api.MapGroup("/players");

        players.MapGet("/", async (CricketContext db) =>
            await db.Players.AsNoTracking().OrderBy(p => p.Id).ToListAsync());

        players.MapGet("/{id:int}", async (int id, CricketContext db) =>
            await db.Players.FindAsync(id) is { } player ? Results.Ok(player) : Results.NotFound());

        players.MapPost("/", async (PlayerInput input, CricketContext db) =>
        {
            var errors = input.Validate();
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var player = new Player();
            input.CopyTo(player);
            db.Players.Add(player);
            await db.SaveChangesAsync();
            return Results.Created($"/api/players/{player.Id}", player);
        });

        players.MapPut("/{id:int}", async (int id, PlayerInput input, CricketContext db) =>
        {
            var errors = input.Validate();
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var player = await db.Players.FindAsync(id);
            if (player is null) return Results.NotFound();
            input.CopyTo(player);
            await db.SaveChangesAsync();
            return Results.Ok(player);
        });

        // Also takes the player out of every saved plan, so that no plan points at a missing player.
        players.MapDelete("/{id:int}", async (int id, CricketContext db) =>
        {
            var player = await db.Players.FindAsync(id);
            if (player is null) return Results.NotFound();
            db.PlayerPositions.RemoveRange(await db.PlayerPositions.Where(p => p.PlayerId == id).ToListAsync());
            db.Players.Remove(player);
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }
}
