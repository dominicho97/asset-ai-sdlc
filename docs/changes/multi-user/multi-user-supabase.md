# Multi-user Supabase setup

The [product spec](../../spec.md) describes the shared Accountable workspace. The [build plan](plan.md) covers Supabase sign-in and Postgres, workspace search, and the user menu. Existing local SQLite data stays in its original file.

## Design

The [product spec](../../spec.md) now provides an overview and links to nine area files. All 16 functional requirements were preserved verbatim. [AGENTS.md](../../../AGENTS.md) and the [review policy](../../REVIEW.md) direct readers to the area files affected by each change. Both `npm test` and `npm run check` passed after the split.

### Prompt used

````markdown
### Design

The spec has grown to over 800 lines, so first split it by product area. Your agent then reads only the parts each change needs.

```
Split docs/spec.md by product area. Keep docs/spec.md at the same path as a short summary of the whole product with an index, and move the detail into one file per area in docs/specs/, such as docs/specs/deals.md. Don't change what the spec says, only where it lives. Update AGENTS.md: read docs/spec.md first, then only the area files the current change touches, and keep the files that a change affects up to date in the same change. Update docs/REVIEW.md so its spec checks cover the area files. Don't change any code.
```
````

## Connect to Supabase

1. In the Supabase dashboard, select the development project. The project used for this setup has ref `ypthbfbhlxhetoyzogsl`.
2. Open **Connect**, choose **Session pooler**, and copy its connection string into `DATABASE_URL` in the repository-root `.env`. Replace the password placeholder with the project’s database password. Percent-encode reserved characters in the password, such as `@` as `%40` and `#` as `%23`. Keep the connection string out of Git. [Supabase Postgres connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres)
3. Set `SUPABASE_URL` to `https://ypthbfbhlxhetoyzogsl.supabase.co` and set `SUPABASE_PUBLISHABLE_KEY` to the publishable key from **Settings → API Keys** for the same project.
4. Under **Authentication → Sign In / Providers**, confirm that **Allow new users to sign up** is off.
5. Add the team members under **Authentication → Users** and give each person their own email and password. Use fictional data for shared demos.

## Run locally

Install dependencies with `npm install` and `uv sync --locked`. From the repository root, `npm run dev` starts Vite and FastAPI for development. For the production-style local run, use `npm run build` followed by `npm start`, then open `http://127.0.0.1:8000`. Both app modes use the configured Supabase project. Migrations run before startup completes, and a new database receives sample data once.

The browser receives the project URL and publishable key from `/auth/config`. FastAPI checks each API request with Supabase Auth and uses the verified user ID for attribution. The database connection string stays on the server. Rows created by the seed show **Sample data**, and editing a row retains its creator.

To reset a disposable development Postgres database, explicitly set `ACCOUNTABLE_RESET_DATABASE_URL` to that database and run `npm run seed` with its app stopped. The command replaces all CRM records in the targeted database.

## Isolated checks

Run `npm test` and `npm run check` one at a time from the repository root. Tests use their own SQLite databases and the fixture Auth adapter. CI needs no Supabase settings.

To collect individual unit-test timings with coverage enabled, set `ACCOUNTABLE_UNIT_TIMINGS_DIR` to an existing temporary directory before running either command. Vitest writes `accountable-vitest.json`, and pytest writes `accountable-pytest.xml`. Vitest uses one worker to reduce contention, and pytest copies a seeded SQLite fixture for tests that do not exercise startup seeding.

For manual or ui-check review, run `npm run dev:fixture` and open `http://127.0.0.1:5173`. Sign in as `alex@example.test` or `sam@example.test` with `fixture-only`. These accounts work only with the local fixture. Stop the fixture with Ctrl+C to remove its temporary database.

## Deploy to Render

Create a Blueprint from `render.yaml` and enter `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in Render. The Docker build compiles the frontend and installs backend runtime dependencies. One free web service runs migrations and serves both the app and API from its `onrender.com` address. Render uses TCP readiness, while `/api/health` requires a valid user session.

After deployment, sign in with a development account and check a detail deep link, shared edits, creator attribution, and finding all three record types by a mixed-case name substring. Check both theme modes and System before signing out.

## Verify the connection

From the repository root, run the local checker:

```powershell
uv run .\check_supabase.py
```

The checker now looks for `.env` next to the script. It checks that the pooler URL and Auth URL point to the same project, attempts a Postgres connection with `SELECT 1`, and checks whether Auth accepts the publishable key and disables sign-ups.

The initial connection check confirmed that Auth accepted the publishable key and sign-ups were off. The implementation run later started the built app against the development Postgres database. A read-only MCP check confirmed migration `0001`, the sample-data initialization marker, row-level security on the CRM tables, and a 64-bit deal value column.

If Postgres refuses the connection, verify the password and its URL encoding in `DATABASE_URL`, then rerun the checker. [Supabase password troubleshooting](https://supabase.com/kb/troubleshooting/how-do-i-reset-my-supabase-database-password-oTs5sB)

## Implementation verification

The local built app started against development Supabase, displayed sign-in on a detail URL in Chrome, and rejected unauthenticated API readiness requests. Live sign-in with a development account and the smoke test of a deployed Render service are pending.

`npm run check` passed with inert Supabase settings and ran 61 Vitest, 62 pytest and 26 Playwright tests. The offline Chrome sales flow also passed with non-local browser requests blocked. The UI checker reviewed all five workspace sections and the three record detail routes in Light and Dark, along with sign-in, keyboard search, the menu and System theme. It saved screenshots under `.playwright-mcp/` and reported no blocking UI defects.

The isolated coverage run kept every unit test under one second. The slowest Vitest case took 0.41 seconds, and the slowest pytest case took 0.59 seconds. In the full check, the slowest Vitest case took 1.26 seconds.

## Add Supabase MCP to Codex

Run this in PowerShell to register the hosted HTTP server for this project with read-only SQL access:

```powershell
codex mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=ypthbfbhlxhetoyzogsl&read_only=true"
```

If Codex does not prompt you to sign in, run `codex mcp login supabase` and complete the browser authorization. Start a new Codex session and run `/mcp` to confirm that `supabase` is connected. MCP authorization and the checker’s Postgres login are separate verification steps. [Codex MCP docs](https://developers.openai.com/codex/mcp) · [Supabase MCP docs](https://supabase.com/docs/guides/ai-tools/mcp)
