using Microsoft.EntityFrameworkCore;
using PlanCrick.Backend.Api;
using PlanCrick.Backend.Data;
using PlanCrick.Backend.Startup;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Online, DATABASE_URL holds the connection string. Local development uses appsettings.json.
var databaseUrl = builder.Configuration["DATABASE_URL"];
var connection = string.IsNullOrWhiteSpace(databaseUrl)
    ? builder.Configuration.GetConnectionString("DefaultConnection")
    : DatabaseUrl.ToConnectionString(databaseUrl);

var origins = (builder.Configuration["CORS_ORIGINS"] ?? "http://localhost:5173,http://localhost:5174")
    .Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries)
    .Select(origin => origin.TrimEnd('/'))
    .ToArray();

builder.Services.AddOpenApi();
builder.Services.AddDbContext<CricketContext>(options => options.UseNpgsql(connection));
builder.Services.AddHostedService<DatabaseMigrator>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(origins).AllowAnyMethod().AllowAnyHeader()));

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseCors();
app.UseAccessKey();

var api = app.MapGroup("/api");
api.MapPlayers();
api.MapPlans();

// /health says that the server is up. /health/ready also checks the database and its tables.
app.MapGet("/health", () => Results.Ok(new { status = "healthy" }));
app.MapGet("/health/ready", async (CricketContext db) =>
{
    try
    {
        if (!(await db.Database.GetPendingMigrationsAsync()).Any()) return Results.Ok(new { status = "ready" });
    }
    catch (Exception ex)
    {
        app.Logger.LogWarning("Not ready: {Reason}", ex.Message);
    }
    return Results.Json(new { status = "database not ready" }, statusCode: 503);
});

app.Run($"http://0.0.0.0:{builder.Configuration["PORT"] ?? "5017"}");
