# PlanCrick

Plan your field for every phase of a cricket match, on a computer or a phone.

## What it does

- **One plan for the whole innings.** Each phase has its own field, for T20, ODI and 8-over matches.
- **A ground drawn to scale.** Drag a player and PlanCrick names the position. Switch to a left-hander and the field mirrors.
- **Rule checks as you go.** Fielders outside the circle, behind square on the leg side and on the leg side in total.
- **Six ready-made fields**, with undo and redo, a bowling note per phase, and a copy-as-text button.
- **Squads and saved plans**, protected by one access key that your team shares.

The 8-over phases are a local rule. Change them, or the limits for any format, in `client/src/lib/cricket.js`.

## Run it on your computer

You need Node.js 22, the .NET 9 SDK and PostgreSQL.

1. Start PostgreSQL and put your password in the connection string in `server/appsettings.json`.
2. Start the server. It creates the tables itself.
   ```bash
   cd server
   dotnet run
   ```
3. In another terminal, start the site, then open http://localhost:5173.
   ```bash
   cd client
   npm install
   npm run dev
   ```

No access key is needed in development unless you set `ACCESS_KEY`.

## Put it online

See [DEPLOYMENT.md](DEPLOYMENT.md).

## Tests

| What | Command |
| --- | --- |
| Rules and plan logic | `cd client && npm test` |
| API, against a running server | `node --test server/tests/api.test.mjs` |
| Browser, web and phone sizes | `cd client && npm run build && npm run test:e2e` |

GitHub Actions runs all of these on every pull request, with the production Docker image and a real PostgreSQL database.

## How it is built

| Folder | What is in it |
| --- | --- |
| `client/src/lib` | Positions, rules, plan changes and API calls, with no React |
| `client/src/store` | App state (Zustand) |
| `client/src/components` | The screens (React) |
| `server/Api` | Player and plan endpoints (ASP.NET Core minimal APIs) |
| `server/Startup` | Database address, access key and automatic migrations |

## API

Send the key in an `X-Access-Key` header.

| Method | Path |
| --- | --- |
| GET, POST | `/api/players` and `/api/plans` |
| GET, PUT, DELETE | `/api/players/{id}` and `/api/plans/{id}` |
| GET | `/health` (server is up), `/health/ready` (database is ready too) |

Deleting a player also takes them out of saved plans.

## License

[MIT](LICENSE)
