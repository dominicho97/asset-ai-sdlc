# Multi-user Supabase setup

The [product spec](../../spec.md) describes the shared Accountable workspace. The [build plan](plan.md) covers Supabase sign-in and Postgres, workspace search, and the user menu. Existing local SQLite data stays in its original file.

## Design

The initial [spec split](../../spec.md) produced an overview and nine area files. All 16 functional requirements were preserved verbatim. [AGENTS.md](../../../AGENTS.md) and the [review policy](../../REVIEW.md) direct readers to the area files affected by each change. Both `npm test` and `npm run check` passed after the split.

### Spec split prompt

````markdown
### Design

The spec has grown to over 800 lines, so first split it by product area. Your agent then reads only the parts each change needs.

```
Split docs/spec.md by product area. Keep docs/spec.md at the same path as a short summary of the whole product with an index, and move the detail into one file per area in docs/specs/, such as docs/specs/deals.md. Don't change what the spec says, only where it lives. Update AGENTS.md: read docs/spec.md first, then only the area files the current change touches, and keep the files that a change affects up to date in the same change. Update docs/REVIEW.md so its spec checks cover the area files. Don't change any code.
```
````

### Multi-user design

The design is the spec diff. The [sign-in](../../specs/auth.md), [records](../../specs/records.md), [workspace](../../specs/workspace.md), and [operations](../../specs/operations.md) specs describe the merged product. Seeded records show **Sample data**, and `/api/health` requires authentication. The Render blueprint relies on TCP readiness.

```text
Read docs/changes/multi-user/intent.md and update docs/spec.md and the area files in docs/specs/ so they describe the product with this change, as it will be once it's merged. Add an area file if the change needs one. Use the brand skill. List any concerns at the top of your reply.
```

## Plan

The [build plan](plan.md) assigns each file one owner and defines the phase order, risks and proof.

```text
Read docs/changes/multi-user/intent.md and docs/spec.md and write docs/changes/multi-user/plan.md with four sections: Files that change, Order of work, Risks and Proof. Order the work in phases: sign-in and the database first, then search, then the user menu. In Files that change, group the files by part, so that each part could be built by a different agent without two of them editing the same file. Proof lists the unit and end-to-end tests. Don't write any code yet.
```

## Build

Implementation added protected routes, Postgres migrations, seeded data and creator attribution first. Workspace search followed, then the initials menu and device-aware theme. The build also added the SQLite and Auth fixture for tests and the single-service Render blueprint.

```text
Implement docs/changes/multi-user/plan.md, following its order of work. Write the tests in its Proof section and run them as you go. Leave the commits to me and update the multi-user documentation
```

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

The configured Supabase session pooler is in `eu-west-1` (Ireland). The blueprint explicitly sets `region: frankfurt`, the nearest available Render region. Verify the region before creating the service. Render cannot change an existing service's region. [Supabase regions](https://supabase.com/docs/guides/platform/regions) · [Render regions](https://render.com/docs/regions)

After deployment, sign in with a development account and check a detail deep link, shared edits, creator attribution, and finding all three record types by a mixed-case name substring. Check both theme modes and System before signing out.

## Verify the connection

From the repository root, run the local checker:

```powershell
uv run .\check_supabase.py
```

The checker now looks for `.env` next to the script. It checks that the pooler URL and Auth URL point to the same project, attempts a Postgres connection with `SELECT 1`, and checks whether Auth accepts the publishable key and disables sign-ups.

The initial connection check confirmed that Auth accepted the publishable key and sign-ups were off. The implementation run later started the built app against the development Postgres database. A read-only MCP check confirmed migration `0001`, the sample-data initialization marker, row-level security on the CRM tables, and a 64-bit deal value column.

If Postgres refuses the connection, verify the password and its URL encoding in `DATABASE_URL`, then rerun the checker. [Supabase password troubleshooting](https://supabase.com/kb/troubleshooting/how-do-i-reset-my-supabase-database-password-oTs5sB)

## Test

```text
Run npm run check and fix failures until it passes. Then use the ui-check subagent to check every page signed in, and show me its report and the screenshots.
```

Fix regressions identified by ui-check and rerun `npm run check`. Use the fixture to sign in as a fictional teammate, then use `npm start` with the development Supabase project and an approved Supabase account. Check the [intent's success criteria](intent.md#success-criteria) and stop the app with Ctrl+C.

```text
Use the Supabase MCP server to check the live database: list its tables, confirm that row-level security is on for every table, and run Supabase's security advisors. Report only.
```

### Build-stage verification

The local built app started against development Supabase, displayed sign-in on a detail URL in Chrome, and rejected unauthenticated API readiness requests. Live sign-in with a development account and the smoke test of a deployed Render service are pending.

`npm run check` passed with inert Supabase settings and ran 61 Vitest, 62 pytest and 26 Playwright tests. The offline Chrome sales flow also passed with non-local browser requests blocked. The UI checker reviewed all five workspace sections and the three record detail routes in Light and Dark, along with sign-in, keyboard search, the menu and System theme. It saved screenshots under `.playwright-mcp/` and reported no blocking UI defects.

The isolated coverage run kept every unit test under one second. The slowest Vitest case took 0.41 seconds, and the slowest pytest case took 0.59 seconds. In the full check, the slowest Vitest case took 1.26 seconds.

### Test-stage verification

The initial `npm run check` passed 149 tests. The UI checker reviewed all five signed-in workspace sections, all three record detail routes, and the Light-only feasibility page. It found two regressions. Keyboard navigation could select an off-screen search result, and the Dark user menu blended into Dashboard cards. The fixes scroll the active search option within its results panel and give the Dark menu a distinct shadow. The local UI report and screenshots are in `.playwright-mcp/`.

The post-fix `npm run check` passed 150 tests, including a new browser regression test for keyboard navigation in a long result list. The UI checker verified both fixes and saved before-and-after screenshots. The local archive `.playwright-mcp/test-stage-screenshots.zip` contains 26 screenshots and both the UI and database reports.

The development fixture ran on alternate localhost ports because port 8000 was occupied. Sam signed in, found Northstar Studio using a mixed-case name substring, verified **Sample data** attribution, and signed out.

The rebuilt frontend was served by `npm start` against development Supabase on port 8001. Chrome showed sign-in on a direct organization URL, and an unauthenticated request to `/api/health` returned 401. The app was stopped with Ctrl+C. Live authenticated acceptance remains pending because an approved Supabase account session was unavailable.

### Live Supabase audit

After `npm start` completed startup against development Supabase, a read-only MCP audit confirmed row-level security on all seven application tables in `public`.

| Application table | Row-level security |
| --- | --- |
| `activities` | On |
| `alembic_version` | On |
| `app_metadata` | On |
| `contacts` | On |
| `deals` | On |
| `organizations` | On |
| `stage_events` | On |

Across all 48 non-system tables, 34 had row-level security enabled. The 14 exceptions were in Supabase-managed schemas, with 11 in `auth`, two in `realtime` and one in `vault`. All 10 `storage` tables had it enabled.

The security advisor returned no errors. It reported **INFO** for RLS enabled without policies on all seven application tables and **WARN** for leaked-password protection disabled in Supabase Auth. The audit changed no database or Auth settings. [RLS advisory](https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy) · [Password security advisory](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)

## Deploy

A fresh reviewer session compared `multi-user` at `7e1000a` with `main` at `e8934ea`. The review was read-only and skipped style.

```text
Use the reviewer subagent to review this branch against main. Report only, skip style.
```

The review reported four Important findings. A rejected request could retry under a different user, concurrent edits could complete an unscheduled follow-up, a new linked record could race a deletion and turn the expected dependency error into a generic 500, and unknown routes landed on the old setup screen after sign-in.

```text
Fix the Important findings from the review. Run npm run check when you're done. Leave the commits to me.
```

The fixes bind retries to the initiating identity, lock the activity before reading state for updates, serialize parent deletion with dependent writes, and send unavailable post-sign-in routes to Dashboard. See [Render setup](#deploy-to-render) for the verified region. Live Supabase sign-in and the deployed Render smoke test remain pending.

The Render blueprint parsed with `region: frankfurt`. The post-fix `npm run check` passed 63 Vitest, 64 pytest and 28 Playwright tests. The locking regression tests ran on SQLite fixtures and checked the SQL compiled for PostgreSQL. No commit was made.

## Add Supabase MCP to Codex

Run this in PowerShell to register the hosted HTTP server for this project with read-only SQL access:

```powershell
codex mcp add supabase --url "https://mcp.supabase.com/mcp?project_ref=ypthbfbhlxhetoyzogsl&read_only=true"
```

If Codex does not prompt you to sign in, run `codex mcp login supabase` and complete the browser authorization. Start a new Codex session and run `/mcp` to confirm that `supabase` is connected. MCP authorization and the checker’s Postgres login are separate verification steps. [Codex MCP docs](https://developers.openai.com/codex/mcp) · [Supabase MCP docs](https://supabase.com/docs/guides/ai-tools/mcp)
