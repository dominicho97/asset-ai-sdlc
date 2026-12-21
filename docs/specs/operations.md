# Application operation and release

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-14 | Every successful mutation persists across browser refresh and application restart. Failed writes never appear as saved. |
| FR-15 | One command starts both services; one command restores sample data; one command runs the complete test suite. |

## Technical design

React and TypeScript with Vite live in `frontend/`, as an npm workspace. FastAPI on Python 3.12 lives in `backend/`, with `pyproject.toml` and `uv.lock` at the repository root. Use uv for Python commands and dependencies. Follow the Node version guidance in TECH_STACK.md.

The frontend calls a JSON API under `/api`. During development, Vite proxies these requests to FastAPI. The UI uses TanStack Table, TanStack Query, Recharts and dnd-kit, with versions locked in the repository. Backend services share domain rules and aggregate calculations across record CRUD, board moves and dashboard endpoints.

## API

| Endpoint family | Behavior |
| --- | --- |
| `GET /api/health` | Local service readiness. |

Use 201 for creation, 204 for successful deletion, 404 for missing records, 409 for dependency-blocked deletion or stale board state, and 422 for invalid input. Errors include a readable message and structured field errors or dependency details. All relationship IDs must reference existing records. A move transaction validates the board revision and returns a new revision; a conflict refreshes the board before retrying.

## Persistence and consistency

The application stores data in `data/accountable.sqlite3` by default, outside Git tracking. `ACCOUNTABLE_DB_PATH` supports an absolute override. SQLite enforces foreign keys and applies schema setup before the API serves requests. Queries use SQLAlchemy Core expressions.

Seed only a newly initialized database, not an existing database whose records the user deleted. Store an initialization marker independently of record counts. Stage updates and their side effects are atomic. Normalize positions for affected columns in one transaction so ordering is deterministic. All mutation paths, including detail forms and board moves, call the same stage-change logic.

After a mutation, refresh or update affected detail, list, board, timeline, follow-up and dashboard state. Do not retain contradictory client caches. The database is the durable source of truth.

## Local operation and sample data

- `npm run dev` starts the backend and frontend together at `http://127.0.0.1:8000` and `http://127.0.0.1:5173`. It prints the frontend URL and stops both on exit.
- `npm run seed` replaces the local dataset with the fictional sample data in one transaction. It refuses to run while the app holds the database lock.
- `npm test` runs the frontend, backend and browser suites, continues after suite failures, and exits nonzero if any suite fails.
- `npm run build` type-checks and builds the frontend for production.

Installation prerequisites and setup commands are in [STATUS.md](../STATUS.md). First-time dependency installation requires internet access. Daily app operation uses installed dependencies and locally bundled fonts and assets.

Use a repeatable fictional seed dataset with roughly 12 organizations, 30 contacts, 36 deals and 70 activities. Cover several industries, all statuses and stages, standalone contacts, late deals, upcoming and overdue follow-ups, completed follow-ups and realistic stage history. Distribute closed deals over the six chart months. Resolve dates relative to the seed date so a fresh reset remains useful; tests inject a fixed clock. Seed generation obeys the same relationship and stage rules as normal records.

## Validation and release acceptance

Vitest covers frontend unit tests, pytest covers backend tests, and Playwright Test runs the end-to-end suite in `e2e/` with installed Google Chrome. Browser tests start their own services. Backend and browser tests use temporary databases separate from the demo database.

| Area | Required evidence |
| --- | --- |
| Persistence and reset | Mutations survive reload and process restart; empty existing data stays empty; reset restores the complete sample dataset. |
| Offline | After setup, disable external network access, launch the app and complete the daily workflow with local fonts/assets. |

Before release, run all suites and manually use a real browser as a salesperson: review overdue follow-ups, open a contact, log a call, schedule and complete follow-ups, create/edit linked records, advance and reorder deals, win a deal, verify customer status and dashboard changes, exercise deletion, refresh and restart. Check every screen visually and require no browser console errors. Verify launch/reset instructions on Mac, Linux and Windows before claiming cross-platform support. Record outcomes and remaining limitations in [STATUS.md](../STATUS.md).
