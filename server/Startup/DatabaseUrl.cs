using Npgsql;

namespace PlanCrick.Backend.Startup;

public static class DatabaseUrl
{
    /// <summary>Turns the postgres:// address that Railway and Render provide into an Npgsql connection string.</summary>
    public static string ToConnectionString(string value)
    {
        if (!value.StartsWith("postgres://") && !value.StartsWith("postgresql://")) return value;

        var uri = new Uri(value);
        var user = uri.UserInfo.Split(':', 2);
        var builder = new NpgsqlConnectionStringBuilder
        {
            Host = uri.Host,
            Port = uri.Port > 0 ? uri.Port : 5432, // Render leaves the port out
            Database = Uri.UnescapeDataString(uri.AbsolutePath.Trim('/')),
            Username = Uri.UnescapeDataString(user[0]),
            Password = user.Length > 1 ? Uri.UnescapeDataString(user[1]) : null,
            SslMode = uri.Query.Contains("sslmode=require") ? SslMode.Require : SslMode.Prefer
        };
        return builder.ConnectionString;
    }
}
