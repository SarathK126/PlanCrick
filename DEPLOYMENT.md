# Put PlanCrick online

The server and database go on Railway or Render. The site goes on Vercel. Set up the server first, because the site needs its address.

## Settings

| Where | Name | Value |
| --- | --- | --- |
| Server | `DATABASE_URL` | The PostgreSQL address |
| Server | `ACCESS_KEY` | A long random value, such as from `openssl rand -hex 24`. Your team types it to open the planner |
| Server | `CORS_ORIGINS` | Your site's address, such as `https://your-app.vercel.app`. Separate several with commas |
| Vercel | `VITE_API_URL` | Your server's address, such as `https://your-server.up.railway.app` |

## 1. Server

### Railway

1. In your project, add a PostgreSQL database.
2. Add a service from this GitHub repo and set its **Root Directory** to `server`. It builds from the Dockerfile.
3. In the service's **Variables**, add `DATABASE_URL` with the value `${{Postgres.DATABASE_URL}}`. If your database has another name, use that in place of `Postgres`. **Railway does not share this with your service by itself.**
4. Add `ACCESS_KEY` and `CORS_ORIGINS`, then deploy.
5. Under **Networking**, generate a domain.

### Render

1. Create a Blueprint from this repo. `render.yaml` sets up the database, the server and a random `ACCESS_KEY`.
2. Enter `CORS_ORIGINS` when asked. You can find `ACCESS_KEY` in the service's environment settings.

### Check it

Open `https://your-server/health/ready`. It should say `ready`. The tables are created on the first start.

## 2. Site

1. Import this repo in Vercel and set the **Root Directory** to `client`.
2. Add `VITE_API_URL`, then deploy. It is read during the build, so redeploy after changing it.
3. Make sure that `CORS_ORIGINS` on the server is exactly your site's address.

## If something is wrong

| What you see | What to do |
| --- | --- |
| "This site is not connected to its server" | Set `VITE_API_URL` in Vercel and redeploy |
| "Could not reach the server" | Check that `/health` opens, then that `CORS_ORIGINS` matches your site's address |
| "ACCESS_KEY is not set on the server" | Add `ACCESS_KEY` to the server's variables |
| `/health/ready` says "database not ready" | Check `DATABASE_URL`. The server log gives the reason, and the server tries again every 10 seconds |
| The key is refused | Compare it with `ACCESS_KEY`. To lock everyone out and start again, change it |
