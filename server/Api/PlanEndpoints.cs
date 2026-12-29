using Microsoft.EntityFrameworkCore;
using PlanCrick.Backend.Data;
using PlanCrick.Backend.Models;

namespace PlanCrick.Backend.Api;

public record PositionInput(int PlayerId, int Phase, int Slot, string? Role, double X, double Y);

public record PlanInput(string? Name, string? Description, string? Format, string? BatterHand, List<string?>? PhaseNotes, List<PositionInput>? Positions)
{
    private static readonly Dictionary<string, int> PhaseCount = new() { ["T20"] = 3, ["ODI"] = 3, ["8Over"] = 2 };

    public Dictionary<string, string[]> Validate()
    {
        var errors = new Dictionary<string, string[]>();
        if (string.IsNullOrWhiteSpace(Name) || Name.Trim().Length > 60) errors["name"] = ["Enter a plan name of up to 60 characters."];
        if ((Description?.Length ?? 0) > 300) errors["description"] = ["Use up to 300 characters."];
        if (BatterHand is not ("R" or "L")) errors["batterHand"] = ["Use R or L."];
        if (Format is null || !PhaseCount.TryGetValue(Format, out var phases))
        {
            errors["format"] = ["Choose T20, ODI or 8Over."];
            return errors;
        }

        if (PhaseNotes is not null && (PhaseNotes.Count > phases || PhaseNotes.Any(n => (n?.Length ?? 0) > 300)))
            errors["phaseNotes"] = ["Use one note per phase, each up to 300 characters."];

        var positions = Positions ?? [];
        if (positions.Any(p => p is null || p.Phase < 0 || p.Phase >= phases))
            errors["positions"] = ["A position is in a phase that this format does not have."];
        else if (positions.Any(p => Math.Abs(p.X) > 75 || Math.Abs(p.Y) > 75))
            errors["positions"] = ["A position is outside the ground."];
        else if (positions.Any(p => p.Role is not (null or "" or "bowler" or "keeper")))
            errors["positions"] = ["A role must be bowler, keeper or empty."];
        else if (positions.GroupBy(p => p.Phase).Any(g =>
                     g.Count() > 11 ||
                     g.Select(p => p.PlayerId).Distinct().Count() != g.Count() ||
                     g.Count(p => p.Role == "bowler") > 1 ||
                     g.Count(p => p.Role == "keeper") > 1))
            errors["positions"] = ["Each phase takes up to 11 different players, with one bowler and one keeper."];
        return errors;
    }

    public void CopyTo(FieldingPlan plan)
    {
        plan.Name = Name!.Trim();
        plan.Description = Description?.Trim() ?? "";
        plan.Format = Format!;
        plan.BatterHand = BatterHand!;
        plan.PhaseNotes = (PhaseNotes ?? []).Select(n => n ?? "").ToList();
        plan.UpdatedAt = DateTime.UtcNow;
        plan.Positions = (Positions ?? []).Select(p => new PlayerPosition
        {
            PlayerId = p.PlayerId, Phase = p.Phase, Slot = p.Slot, Role = p.Role ?? "", X = p.X, Y = p.Y
        }).ToList();
    }
}

public static class PlanEndpoints
{
    public static void MapPlans(this RouteGroupBuilder api)
    {
        var plans = api.MapGroup("/plans");

        plans.MapGet("/", async (CricketContext db) =>
            await db.FieldingPlans.AsNoTracking().Include(p => p.Positions).OrderByDescending(p => p.UpdatedAt).ToListAsync());

        plans.MapGet("/{id:int}", async (int id, CricketContext db) =>
            await db.FieldingPlans.AsNoTracking().Include(p => p.Positions).FirstOrDefaultAsync(p => p.Id == id)
                is { } plan ? Results.Ok(plan) : Results.NotFound());

        plans.MapPost("/", async (PlanInput input, CricketContext db) =>
        {
            var errors = await Check(input, db);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var plan = new FieldingPlan();
            input.CopyTo(plan);
            db.FieldingPlans.Add(plan);
            await db.SaveChangesAsync();
            return Results.Created($"/api/plans/{plan.Id}", plan);
        });

        plans.MapPut("/{id:int}", async (int id, PlanInput input, CricketContext db) =>
        {
            var errors = await Check(input, db);
            if (errors.Count > 0) return Results.ValidationProblem(errors);

            var plan = await db.FieldingPlans.Include(p => p.Positions).FirstOrDefaultAsync(p => p.Id == id);
            if (plan is null) return Results.NotFound();
            db.PlayerPositions.RemoveRange(plan.Positions);
            input.CopyTo(plan);
            await db.SaveChangesAsync();
            return Results.Ok(plan);
        });

        plans.MapDelete("/{id:int}", async (int id, CricketContext db) =>
        {
            var plan = await db.FieldingPlans.FindAsync(id);
            if (plan is null) return Results.NotFound();
            db.FieldingPlans.Remove(plan); // Positions go with it
            await db.SaveChangesAsync();
            return Results.NoContent();
        });
    }

    private static async Task<Dictionary<string, string[]>> Check(PlanInput input, CricketContext db)
    {
        var errors = input.Validate();
        if (errors.Count > 0) return errors;
        var ids = (input.Positions ?? []).Select(p => p.PlayerId).Distinct().ToList();
        if (await db.Players.CountAsync(p => ids.Contains(p.Id)) != ids.Count)
            errors["positions"] = ["A player in this plan has been removed from the squad."];
        return errors;
    }
}
