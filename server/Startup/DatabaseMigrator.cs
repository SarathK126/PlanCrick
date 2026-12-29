using Microsoft.EntityFrameworkCore;
using PlanCrick.Backend.Data;

namespace PlanCrick.Backend.Startup;

/// <summary>Creates or updates the tables at startup. Keeps trying, so the server recovers once the database is reachable.</summary>
public class DatabaseMigrator(IServiceProvider services, ILogger<DatabaseMigrator> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stop)
    {
        while (!stop.IsCancellationRequested)
        {
            try
            {
                using var scope = services.CreateScope();
                await scope.ServiceProvider.GetRequiredService<CricketContext>().Database.MigrateAsync(stop);
                logger.LogInformation("The database is ready.");
                return;
            }
            catch (Exception ex) when (!stop.IsCancellationRequested)
            {
                logger.LogError("Could not set up the database: {Reason} Check DATABASE_URL. Trying again in 10 seconds.", ex.Message);
                await Task.Delay(TimeSpan.FromSeconds(10), stop);
            }
        }
    }
}
