Implementation is in progress, following `docs/plan.md` in milestone order. No commits have been made.

## Setup and daily commands

Prerequisites: Node.js 24 or later, Python 3.12 managed through uv, and Google Chrome. Initial setup requires internet: `npm install`, `uv sync --locked`, and, if Chrome is absent, `npx playwright install chrome`. On Windows PowerShell with script execution disabled, use `npm.cmd` / `npx.cmd`.

- `npm run dev`: start both localhost services; open http://127.0.0.1:5173. Ctrl+C stops the owned service trees. Ports already in use cause a clear failure.
- `npm run seed`: stop the app first, then explicitly replace the current dataset with fictional examples. Reset refuses while the app holds its database lock.
- `npm test`: non-watch Vitest, pytest through uv, then isolated Chrome tests. It checks the demo database digest before/after. Tests never reuse developer services.
- `npm run build`: TypeScript compilation and production frontend build.

Daily Python execution uses `uv run --offline --no-sync`; installation is separate. The default database is `data/accountable.sqlite3`, resolved from the repository root. `ACCOUNTABLE_DB_PATH` supports an absolute override. Test mode refuses the default demo path. Runtime data and reports are ignored by Git.

## Implementation evidence — Windows, 2026-12-10

Milestone 1 foundation: root npm workspace and uv lock, React/Vite shell, FastAPI health, owned subprocess lifecycle, disposable per-test ports/database, explicit backend restart fixture, local licensed fonts, and Windows/macOS/Linux CI matrix are implemented. The development board fixture is at `/feasibility`; it is not the production pipeline.

Executed: `uv sync`, `npm.cmd install`, `npm.cmd audit fix` (zero reported vulnerabilities), `uv run --offline --no-sync pytest`, `npm.cmd run build`, `npm.cmd test`, and focused `node node_modules/@playwright/test/cli.js test` runs. Initial Chrome feasibility run passed 2/2 tests at 1280 × 720: cold-cache external-request blocking, backend restart/readiness, keyboard reorder, pointer drop into an empty stage, and horizontal overflow. Later runs expanded the suite and exposed test synchronization issues; subsequent outcomes are recorded below. Same/cross-column first/middle/last permutations still need fuller browser coverage before calling the feasibility gate exhaustive.

Milestone 2 organization implementation: persistent SQLAlchemy Core storage, schema-version checks, independent initialization marker, fictional organization seed, transactional reset and shared process lock; organization CRUD/search/stable sort API and branded list/detail/forms; confirmation dialogs, retained input/errors and unsaved-change dismissal. Executed tests: 12/12 pytest and 4/4 Vitest passed; TypeScript and production build passed. Focused Chrome organization CRUD/restart/focus scenario passed (1/1), including cancellation and confirmed deletion without console errors. Browser tests caught and drove fixes for label/error separation, explicit dialog focus trapping/restoration, and delete invalidation ordering. Reports: ignored `playwright-report/` and `test-results/` (screenshots/traces on failure).

Milestone 3 implementation: contacts schema upgrade preserves organizations; standalone/linked contact CRUD, status defaults, email-validator installed with `uv add`, combined search/status filters, stable sorting, linked detail navigation, organization deletion blockers with record links, and 30 fictional contacts. `npm.cmd run build` passed. Current clean aggregate run passed 6/6 Vitest and 19/19 pytest; five Chrome scenarios are in progress. Added table interaction and duplicate-submit tests; the table test found a search focus-loss bug, fixed by retaining query data during filter fetches. Browser development found select labels including options, corrected with explicit label associations. Windows temporary-directory removal retries transient busy handles after owned child process shutdown. Focused contact workflow passed during diagnosis; clean rerun remains required.

Remaining work: complete milestone-2 browser/visual review and milestone-1 operational/permutation evidence, then milestones 3–8 (contacts, deals/stage rules, activities, integrated pipeline, dashboard, complete seed and release evidence). Navigation destinations other than Organizations remain explicitly incomplete. The app is not an MVP release. macOS/Linux CI has been configured but not executed here; Windows results do not establish cross-platform support. Full offline CRUD/sales-day and both required visual viewports are still planned.

## Earlier planning history

- Added the README Build plan stage, documenting intent/spec inputs, the four-section plan and unit/E2E proof, feasibility review and further interrogation prompts. Clarified that application code and planned tests are not implemented yet.

- Interrogated and expanded `docs/plan.md` for a standalone engineering handoff: explicit scope/fields/API contracts, atomic board movement, cache invalidation, network ambiguity, reset safety, startup/test lifecycle, highest-risk milestone, rejected alternatives and concrete acceptance examples. Remaining feasibility checks are identified; no application code or tests were implemented in this documentation step.

- Reviewed `docs/plan.md` for delivery feasibility and revised sequencing into end-to-end milestones. Added early drag-and-drop/offline feasibility checks, explicit browser restart fixtures, cross-platform validation infrastructure/dependencies and guidance to avoid duplicated test coverage. No application code was written; no delivery date is committed.

- Created `docs/plan.md` from intent and specification with four sections: files that change, order of work, risks and proof. Proof lists planned pytest, Vitest, API/database integration and Playwright end-to-end coverage plus manual release checks. No application code was written for this planning step.

- Added the Design stage to the README's Anthropic SDLC workflow: intent-to-spec prompt, HTML mockup and Playwright screenshot prompt, links to all options, and the selected dashboard 02 / pipeline 03 combination.

- Selected visual direction: mockup 02's dashboard and navigation with mockup 03's pipeline board (muted columns, white cards and dot stage headers). Combined in `docs/mockups/04-selected-direction.html` with a visually reviewed Playwright screenshot beside it. Original options remain available.

- Created three brand-based HTML design studies in `docs/mockups/`, each with dashboard and pipeline sections and a full-page Playwright screenshot beside it: `01-sales-workspace`, `02-daily-focus`, and `03-pipeline-perspective` (`.html` / `.png`). Open an HTML file directly in a browser; brand fonts are bundled in `assets/` with their licenses. `uv run --no-project docs/mockups/generate.py` regenerates the HTML.
- Mockup validation: visually reviewed screenshots at 1600px, checked 1280px layouts for page overflow, and exercised follow-up completion and stage-menu movement with updated open/weighted totals and timeline entries. No JavaScript page errors. These are visual prototypes: no backend, persistent changes, full forms or drag-and-drop; monthly charts are illustrative. Application implementation has not started.

- Created `docs/spec.md` with MVP requirements, domain rules, explicit implementation decisions, brand-led screen design, API and persistence design, sample data, offline operation and release acceptance checks. Application implementation has not started.

- Moved the README intent interview section to the bottom under `Anthropic SDLC`, as the first step of the plan stage.

- Added the intent-refinement interview prompt to `README.md`, including the preference for yes/no questions one at a time.

- Updated `docs/intent.md` after the scope interview: B2B salesperson workflow, all listed features required with no fixed deadline, optional contact organizations, required deal main contacts, blocked deletion of linked organizations/contacts, stage probability defaults with editable Won/Lost values, automatic customer status on a win, offline use after installation, fictional data and a full-sales-day acceptance scenario.

- Added README notes on `/status` for usage and `/compact` for reducing conversation context in Codex CLI.

- Added root `settings.local.json` with the standard Playwright MCP server definition. Codex uses `config.toml` rather than this JSON file; client registration is separate.
- Moved all brand guidelines into the project skill `.agents/skills/brand/SKILL.md`, for any UI work; removed `docs/BRAND.md` and its entry in `AGENTS.md`.
- Documented uv usage, Playwright MCP configuration for Codex, and the project brand skill in `README.md`. Verified uv is installed; Codex CLI is not on the terminal PATH, so CLI MCP registration remains unverified.
- Documented the `frontend-design` skill installation command, project location, and usage alongside `brand` in `README.md`.
- Updated `README.md` to record the Playwright MCP command used and clarify the command pattern for installing project-level skills for Codex.
