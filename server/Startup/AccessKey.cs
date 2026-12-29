using System.Security.Cryptography;
using System.Text;

namespace PlanCrick.Backend.Startup;

public static class AccessKey
{
    public const string Header = "X-Access-Key";

    /// <summary>
    /// Every /api request must carry the team's key. Without a key set, the API is open in development
    /// and closed everywhere else, so a forgotten setting never leaves the data public.
    /// </summary>
    public static void UseAccessKey(this WebApplication app)
    {
        var key = app.Configuration["ACCESS_KEY"];
        if (string.IsNullOrWhiteSpace(key))
        {
            if (app.Environment.IsDevelopment()) return;
            app.Logger.LogError("ACCESS_KEY is not set, so the API will refuse every request. Add it to this service's variables.");
        }

        app.UseWhen(context => context.Request.Path.StartsWithSegments("/api"), api => api.Use(async (context, next) =>
        {
            if (string.IsNullOrWhiteSpace(key))
            {
                await Results.Problem("ACCESS_KEY is not set on the server.", statusCode: 503).ExecuteAsync(context);
                return;
            }

            if (!Matches(context.Request.Headers[Header].ToString(), key))
            {
                await Results.Problem("The access key is missing or wrong.", statusCode: 401).ExecuteAsync(context);
                return;
            }

            await next(context);
        }));
    }

    private static bool Matches(string given, string expected) => CryptographicOperations.FixedTimeEquals(
        SHA256.HashData(Encoding.UTF8.GetBytes(given)), SHA256.HashData(Encoding.UTF8.GetBytes(expected)));
}
