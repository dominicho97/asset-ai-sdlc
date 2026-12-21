# Multi-user build plan

[Intent](intent.md) · [Product specification](../../spec.md)

## Files that change

Each group owns its files throughout the build. New filenames are proposed. Search and the user menu export their own components and the search router exports its routes. The foundation owner wires these into the shared entry points at the relevant phase boundary. Other owners work through those interfaces.

| Part | Exclusive file ownership |
| --- | --- |
| 1A. Backend sign-in, database and shared integration | `backend/app/main.py` for the protected API, app startup, production frontend serving and search router registration. `backend/app/auth.py` (new), `config.py`, `database.py`, `contracts.py`, `seed.py`, existing CRM modules under `backend/app/api/` and `backend/app/services/` for configuration, verification, persistence and attribution. Excludes the new search router and service. Root `alembic.ini` and `backend/migrations/` (new), `pyproject.toml`, `uv.lock`, and the existing backend tests plus new `test_auth.py` and `test_attribution.py`. Excludes the new search tests. |
| 1B. Frontend sign-in, attribution and shared integration | `frontend/src/main.tsx` and `main.test.tsx` for the session gate and composition of the shared top bar. `frontend/src/auth/` (new) for the session provider, screen, styles and tests. `frontend/src/lib/api.ts` and `contracts.ts` for authenticated requests and attribution contracts. Organization, contact, deal and Dashboard page files and their existing tests, plus `components/Timeline.tsx` and its test for creator labels. `frontend/package.json` and root `package-lock.json` for the browser Auth dependency. |
| 1C. Launch, deployment and test harness | `scripts/dev.mjs`, `processes.mjs`, `seed.mjs`, `test.mjs` and `check.mjs`, root `package.json`, `render.yaml` and `.env.example` (new), `playwright.config.ts`, `e2e/fixtures/`, and existing browser specs except `dark-mode.spec.ts`. Add `e2e/auth.spec.ts` and `e2e/attribution.spec.ts`. Own the UI-check fixture workflow and any required updates to `docs/subagents.md`, `docs/STATUS.md` and setup instructions in `README.md`. |
| 2. Workspace search | New `backend/app/api/search.py`, `backend/app/services/search.py`, `backend/tests/test_search.py`, `frontend/src/search/` for the client, component, styles and unit tests, and `e2e/search.spec.ts`. Use the shared request and database interfaces without editing their files. |
| 3. User menu and theme | New `frontend/src/components/UserMenu.tsx`, its test and styles, existing `frontend/src/lib/theme.ts` and `theme.test.ts`, `frontend/src/styles.css` for shared theme and top-bar styling, and `e2e/dark-mode.spec.ts`. Use the session identity and sign-out action exposed by 1B. |

Use Psycopg 3 as the SQLAlchemy Postgres driver because the existing SQLite driver cannot connect to Supabase. Use Alembic for versioned, repeatable startup migrations against a persistent database. Use the Supabase JavaScript client for password sign-in, session refresh and sign-out so the browser uses the maintained Auth lifecycle. Keep backend verification behind one adapter and use Supabase's authenticated user lookup with a bounded timeout. Use the existing HTTP and test tooling where practical. Any additional dependency needs a separate justification in this plan.

## Order of work

1. **Sign-in and database.** Add separate app and test configuration. Use repository-root local settings through the launch commands and Render environment variables for deployment. Give pytest, Playwright and ui-check an explicitly constructed SQLite application with a local Auth adapter and fictional identities. Register all API routes, including readiness, behind the same authentication boundary. Update dev and browser readiness callers to work without a public API route. Keep the fixture entry point outside the deployment startup path.

   Add versioned schema migrations, use Postgres in the real application, and keep SQLAlchemy Core as the query layer. Port the existing table search off SQLite-only functions in this phase so switching databases preserves existing list behavior. Serialize competing board updates, preserve transaction boundaries and seed only a fresh database. Keep the development reset explicit. Thread the verified actor through CRUD, follow-ups, moves and status promotions. Persist stable attribution and a readable creator label, including the sample-data label. Add sign-in, sign-out, session restore, deep-link return, cache clearing and creator labels to the frontend. Follow the brand skill for new surfaces.

   Make FastAPI serve the built app and API from one origin, run migrations before readiness, and configure Render's free service to use the same startup path as the local production-style run. Bind to the platform port and supply Supabase settings in Render. Test the foundation before adding search.
2. **Workspace search.** Implement the name-only search endpoint with shared Unicode case-folding semantics for Postgres and SQLite. Add a keyboard-operable top-bar field with labelled results, direct detail links and empty and failure states. Keep results independent of table filters. The foundation owners register the protected router and mount the search component.
3. **User menu.** Derive initials from the signed-in identity, expose the selected theme, and use the session's sign-out action. Replace the rail toggle with Light, Dark and System in the top bar. Preserve existing Light and Dark preferences, apply the theme to sign-in, and follow device changes while System is active. The frontend foundation owner mounts the menu and removes the old toggle from the shared shell. Run the combined acceptance checks.

## Risks

| Risk | Mitigation |
| --- | --- |
| A real configuration leaks into tests or the test sign-in path reaches the deployed app | Construct test settings before reading local configuration, fail if fixtures target a shared database, and keep the local Auth adapter outside production startup. Test with and without local settings and with outbound network access disabled after setup. |
| A session change exposes cached CRM data or accepts a spoofed actor | Gate queries on the session, cancel and clear cached work on sign-out or identity change, and derive the actor exclusively from the verified token. Keep the database URL out of browser configuration and avoid logging credentials or tokens. |
| Postgres exposes SQLite assumptions or races between users | Check wide money values, constraints, literal substring matching, ordering and concurrency explicitly. Test overlapping moves and writes as well as startup and seed retries. Use the existing board revision check inside the same transaction as the move. |
| Startup migration or readiness breaks the free service | Run migration and initialization before accepting requests. Exercise the same start command locally, verify deep links and API responses, and keep Render on its TCP probe while HTTP readiness requires a token. |
| The unit timing target is missed on current tests | Measure individual tests at the start and end. Use local fixtures, controlled clocks and deterministic UI events. Fix slow cases and rerun with coverage enabled to check the one-second limit. |

## Proof

### Unit and API tests

- **Authentication and isolation.** Exercise valid, missing, expired and invalid credentials across protected route families, including search and readiness. Verify payload actor values cannot affect attribution. Verify production app composition excludes test sign-in, and that fixture configuration selects SQLite even when Supabase settings exist. Test session restoration, refresh failure and clearing client cache on sign-out or identity change.
- **Database and attribution.** Cover startup and migration retries, initial seed vs. restart of an emptied database, reset safeguards, stable creator and last-editor updates for all four record types, sample labels, follow-up completion and reopening, and deal-move side effects. Keep the existing CRUD, financial precision, foreign key and stale board revision checks.
- **Search.** Verify partial mixed-case and Unicode names, literal wildcard characters, empty and unmatched input, all three record types and correct detail targets. Cover loading, failed search, keyboard selection and suppression of stale results in the frontend.
- **User menu and theme.** Verify initials and fallback, accessible menu operation, selection, sign-out callback, existing theme preference restoration, and device changes in System mode without overriding explicit themes.

### Playwright end-to-end tests

- Open signed-out workspace and detail URLs, sign in with a fictional account, and return to the requested page. Exercise failed sign-in, authenticated readiness, session expiry, sign-out and Back/refresh without access to previous workspace data.
- Create an organization, a contact, a deal and an activity as one fictional user. Use a second session to see and edit shared rows. Verify **Added by** stays with the first user and seeded rows show **Sample data**. Keep the existing offline sales-day, restart, drag-and-drop and failure coverage running through the isolated sign-in fixture.
- Find one record of each type by a mixed-case name substring, use the keyboard to open a result, and verify an active table filter does not restrict workspace search. Cover no matches and Escape.
- Switch Light, Dark and System from the initials menu, check persistence after reload and browser restart, emulate device theme changes and sign out from the menu. Run ui-check on the same isolated fixture and inspect the sign-in screen and workspace controls in both themes.

### Release checks

- Run root `npm test` and `npm run check` sequentially. Run the complete check after setup with outbound network access disabled, with and without local Supabase settings using an isolated test environment. Confirm CI needs no secrets and collect per-test Vitest and pytest timings to verify every individual unit test stays below one second locally.
- In a separate manual run, start the built app locally using the Render migration and FastAPI startup flow. Sign in against development Supabase with approved test accounts. Compare representative Unicode and wildcard search results with the SQLite fixture, verify persistence and overlapping edits, and check deep links, API authentication and attribution. Smoke-test the deployed `onrender.com` service and record evidence in `docs/STATUS.md`.
