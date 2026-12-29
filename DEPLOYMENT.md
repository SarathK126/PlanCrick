# Put PlanCrick online

The database is on Neon, the server on Render and the site on Vercel. Set them up in that order, because each needs the address of the one before.

## 1. Database, on Neon

1. Create a project at [neon.com](https://neon.com). Pick the Singapore region, to match the server.
2. Press **Connect**, turn **Connection pooling** off, and copy the connection string. It starts with `postgresql://`. Treat it like a password.

## 2. Server, on Render

1. At [render.com](https://render.com), create a **Blueprint** from this repo. `render.yaml` has the settings.
2. When asked for `DATABASE_URL`, paste Neon's connection string, then apply.
3. When it has deployed, open `https://your-server.onrender.com/health/ready`. It should say `ready`. The tables are created on the first start.
4. Under **Environment**, copy `ACCESS_KEY`. Your team types it to open the planner.

On the free plan the server sleeps when nobody uses it. The first visit after that takes about a minute.

## 3. Site, on Vercel

1. Import this repo and set the **Root Directory** to `client`.
2. Set `VITE_API_URL` to the server's address, such as `https://your-server.onrender.com`.
3. Deploy. The address is read during the build, so redeploy after changing it.

If your site is not at `https://plan-crick.vercel.app`, change `CORS_ORIGINS` on Render to its address. Separate several with commas.

## If something is wrong

| What you see | What to do |
| --- | --- |
| "This site is not connected to its server" | Set `VITE_API_URL` in Vercel and redeploy |
| "Could not reach the server" | Check that `/health` opens on the server, then that `VITE_API_URL` and `CORS_ORIGINS` are right |
| "ACCESS_KEY is not set on the server" | Add `ACCESS_KEY` on Render |
| `/health/ready` says "database not ready" | Check `DATABASE_URL`. The server log gives the reason, and the server tries again every 10 seconds |
| The key is refused | Compare it with `ACCESS_KEY` on Render. To lock everyone out and start again, change it |

The server is a plain Docker image, so any host that runs one will do. Give it `DATABASE_URL`, `ACCESS_KEY`, `CORS_ORIGINS` and, if the host doesn't set it, `PORT`.
