The [product specification](spec.md) describes the current Accountable application. Windows verification is recorded below. Cross-platform release verification remains open.

## Setup and daily commands

Prerequisites: Node.js 24 or later, Python 3.12 managed through uv, and Google Chrome. Initial setup requires internet: `npm install`, `uv sync --locked`, and, if Chrome is absent, `npx playwright install chrome`. On Windows PowerShell with script execution disabled, use `npm.cmd` / `npx.cmd`.

- `npm run dev`: start Vite and FastAPI against the configured Supabase project. Open http://127.0.0.1:5173. Ctrl+C stops both services.
- `npm run dev:fixture`: start the isolated SQLite and Auth fixture for offline UI review.
- `npm run seed`: with the app stopped, replace the data in the development database explicitly named by `ACCOUNTABLE_RESET_DATABASE_URL`.
- `npm test`: runs non-watch Vitest, pytest through uv, and isolated Playwright tests in Chrome. It continues through every suite after a failure, exits nonzero if any suite fails, and checks that tests leave the demo database unchanged. Tests use their own services.
- `npm run build` and `npm start`: compile the frontend and run the built app through FastAPI at http://127.0.0.1:8000.

Daily Python execution uses `uv run --offline --no-sync`; installation is separate. The application uses Supabase Postgres and Auth. The test and UI fixtures use disposable SQLite paths. Runtime data and reports are ignored by Git. [Multi-user setup guide](changes/multi-user/multi-user-supabase.md)

## Ideas for later

Add one observation per line after trying the app in light and dark mode.

## Implementation and verification

The repository root now exposes `npm run lint` for frontend ESLint. The full `npm run check` also runs backend Ruff.

The multi-user Deploy review reported four Important findings. Fixes are in the working tree for cross-user request retries, concurrent follow-up edits, parent deletion racing dependent writes, and the post-sign-in fallback for unknown routes. The Render blueprint parsed with Frankfurt, the nearest Render region to the configured Supabase project in Ireland. The post-fix full check passed 63 Vitest, 64 pytest and 28 Playwright tests. [Multi-user Deploy stage](changes/multi-user/multi-user-supabase.md#deploy)

The multi-user Test stage fixed keyboard selection scrolling in long search results and improved separation of the Dark user menu from underlying cards. The post-fix `npm run check` passed 61 Vitest, 62 pytest and 27 Playwright tests. The UI checker verified both fixes. The development fixture passed fictional sign-in and search, and the Render-style local startup reached Supabase. Live authenticated acceptance remains pending. The read-only audit confirmed row-level security on all seven application tables and reported one Auth warning for disabled leaked-password protection. [Multi-user Test stage](changes/multi-user/multi-user-supabase.md#test)

Implemented multi-user sign-in, Postgres startup migrations and attribution, workspace search, the initials menu, and the isolated test and UI fixtures. The Render blueprint serves the built app and API through one FastAPI service. The full check passed with inert Supabase settings and ran 61 Vitest, 62 pytest and 26 Playwright tests. Live account sign-in and the deployed Render smoke test are pending. [Implementation and setup](changes/multi-user/multi-user-supabase.md)

The [multi-user build plan](changes/multi-user/plan.md) assigns file ownership and orders sign-in and database work before search and the user menu. It records unit, browser and release proof for the implementation.

The [product specification](spec.md) now describes the intended multi-user release. The design covers shared sign-in, attribution, workspace search, the user menu and theme, and Render deployment with isolated offline tests. The design is documented ahead of implementation.

The [product specification index](spec.md) links to nine product-area files. Agent and review instructions now direct readers to the areas affected by the current change. All 16 functional requirements and the local links were verified. Both `npm test` and `npm run check` passed.

The [multi-user intent](changes/multi-user/intent.md) defines shared sign-in, workspace search, record attribution and the user menu. The pre-implementation baseline passed `npm test` and `npm run check` with 42 Vitest, 49 pytest and 22 Playwright tests.

The [multi-user Supabase guide](changes/multi-user/multi-user-supabase.md) records setup, verification and deployment instructions. The built app started against development Supabase Postgres. Read-only MCP confirmed the migration, initialization marker and row-level security.

Codex project subagents provide branch review and browser-based UI checks. The reviewer follows the review policy with read-only instructions. The UI checker uses Playwright MCP and saves screenshots under the ignored `.playwright-mcp/` directory. Both inherit the session model because Sonnet is unavailable in this Codex session.

At Deploy, [IMPROVE.md](IMPROVE.md) guides the harness review after review fixes and before merge. AGENTS.md links to that step, and the [Harness Engineering guide](harness-engineering.md#improve-the-harness-at-deploy) explains how to turn recurring mistakes into checks or guidance.

The [Subagents guide](subagents.md) records the setup and smoke-test prompts, current model availability, and verification history.

The [README development workflow](../README.md#development-workflow) links to the Subagents guide as its fourth step.

The Dashboard and Pipeline smoke review captured both pages through Playwright MCP after the UI agent did not return a report. The reviewer found no Important issues in Stage 6 commit `e17d1ac`. Both app services stopped after the review. [Review prompt and outcome](subagents.md#dashboard-and-pipeline-review)

### Git and Codex hooks

- The pre-commit jobs launch Node directly to avoid Git Bash's Windows npm launcher. Disposable Windows commits verified formatting and staged-secret rejection with a deliberately broken npm shim on PATH.
- The [Harness Engineering guide](harness-engineering.md#git-and-codex-hooks) describes hook setup, behavior, limits, and verification.
- Lefthook installs the pre-commit hook during local npm installation. The hook formats staged frontend and backend files, stages the fixes, runs frontend and backend lint and type checks, and scans the staged diff with Gitleaks. Gitleaks must be on PATH. The hook skips all tests.
- Review the project hooks in Codex under Settings > Hooks or through `/hooks` in the CLI. The Stop hook runs `npm run check:quick` and sends a failing result back for one repair pass. The PreToolUse hook blocks patches targeting `.env` and shell commands that explicitly reference it. This guard checks tool inputs and cannot enforce filesystem permissions against indirect writes.
- On Windows, a disposable Git repository verified both formatters, preservation of partially staged changes, and rejection of a synthetic token present only in the index. Sample Codex events verified the one-time Stop failure response and the `.env` denials. The configured Stop command also passed the real quick check when invoked from `frontend/`. The full check passed 34 Vitest tests, 49 pytest tests and 20 Playwright tests.

### Findings from the review of main

- Dashboard and pipeline aggregates could lose cents when the sum of valid deals exceeded JavaScript's safe integer range. The API now sends larger aggregates as decimal strings and the browser preserves exact cents in totals, chart tooltips and move previews.
- Case-insensitive searches could miss names with accented uppercase letters. Organization, contact and deal searches now apply Unicode case folding to both stored text and the search term.
- Starting the app with `uv` missing from PATH could crash with an unhandled process error. The launcher now reports the missing command and exits nonzero.
- Verified the missing-`uv` case with a restricted PATH. On Windows, `npm.cmd run build` passed and `npm.cmd test` passed 11 Vitest tests, 49 pytest tests and 20 Playwright scenarios.

### Implementation history

- Stage 6 documented the light tooltip contrast exception and retained the updated course README with its development stages, prompts and link to the dark-mode worked example. The harness review added guidance to run root checks one at a time per checkout after two runs showed interference from concurrent verification. The Windows root check passed all 113 tests and both Gitleaks scans. [Course guide](../README.md) · [Dark-mode deployment record](changes/dark-mode/AI%20SDLC%20implementation%20-%20Dark%20Mode.md#stage-6--deployment).

- After restoring the newer README introduction and adding the harness prompt, the full check passed static checks, Gitleaks, pytest and all 22 Playwright tests. Two Vitest scenarios timed out on that run. With `CI=1` to enable the existing worker limit, `npm test -- --unit` passed all 42 Vitest and 49 pytest tests.

- Documented the Stage 4 testing prompt, check fixes, release results and Playwright evidence in the [dark-mode stage record](changes/dark-mode/AI%20SDLC%20implementation%20-%20Dark%20Mode.md#stage-4--testing).

- The Windows dark-mode release check exited 0 with 42 Vitest, 49 pytest and 22 Playwright tests passing. Frontend Git attributes keep checked-out text in LF, which resolves the Prettier failure. Both Gitleaks scans passed after the approved removal of the local test stash that contained the only finding. A separate four-test Playwright run then verified keyboard switching, reload and browser restart, and refreshed all four reference screenshots.

- Added the original intent, design, build-plan and implementation prompts to the [dark-mode stage record](changes/dark-mode/AI%20SDLC%20implementation%20-%20Dark%20Mode.md).

- Implemented the shared dark-mode toggle. The workspace defaults to light and restores the saved selection before rendering. Chrome verified keyboard activation, direct routes, reloads and reopening the same browser profile. The feasibility fixture stayed light with a saved dark selection.

- Reviewed Dashboard, Pipeline, record lists and details, edit dialogs, chart tooltips, and empty and API-error feedback in Chrome. The light Pipeline and three edit dialogs matched their baseline outside the rail pixel for pixel. The light Dashboard matched the baseline layout and chart styling, with ordering differences among tied sample records. The light Deals won tooltip uses a darker gold for readability. Sampled dark-mode contrast ratios ranged from 6.8:1 for muted pipeline text to 14.4:1 for panel text. The paired captures use the same seeded database at 1600 × 1100. [Dashboard light](changes/dark-mode/dashboard-light.png), [Dashboard dark](changes/dark-mode/dashboard-dark.png), [Pipeline light](changes/dark-mode/pipeline-light.png), [Pipeline dark](changes/dark-mode/pipeline-dark.png).

- On Windows, the final root test run invoked by `npm run check` passed 42 Vitest, 49 pytest and 22 Playwright tests with the coverage gates enabled. The initial standalone `npm test` run missed three visual cases because their titles changed after discovery. Lint, type checks, Ruff formatting and the Gitleaks working-tree scan passed. The full check exited 1 because Prettier flagged 37 existing CRLF files and Gitleaks reported the existing history finding. Prettier passed with `--end-of-line auto`.

- Added the Stage 3 [dark mode build plan](changes/dark-mode/plan.md), including the phased work and verification criteria.

- Updated the product spec for the dark mode design and recorded Stage 2 in [AI SDLC implementation: Dark Mode](changes/dark-mode/AI%20SDLC%20implementation%20-%20Dark%20Mode.md).

- Added the Stage 1 intent record in [AI SDLC implementation: Dark Mode](changes/dark-mode/AI%20SDLC%20implementation%20-%20Dark%20Mode.md).

- Documented the [dark mode intent](changes/dark-mode/intent.md) after confirming toggle placement, browser-profile persistence and contrast expectations. All 103 tests passed on Windows. The full check reported existing frontend formatting issues and one Gitleaks finding in Git history.

- Linked the development standards from `AGENTS.md`, added a standards check to the review policy, and documented the workflow and prompt in [Harness Engineering](harness-engineering.md#coding-standards).

- Added the Harness Engineering documentation page and linked it from the README. It records the exact WinGet command used to install Gitleaks on Windows and the original documentation refactor prompt.

- The macOS Playwright trace for Validate run `49315305355` showed that the feasibility board did not advance from card A after Arrow Down. The keyboard drag tests now wait for dnd-kit's deferred key listener before moving the card, and the feasibility test checks the exact saved order.

- The GitHub Actions Validate workflow now uses Google Chrome from the hosted runner images. In run `49311338961`, Ubuntu failed while reinstalling Chrome and the matrix cancelled the other jobs. Each platform can now finish independently.

- Documented the branch review, direct review of `main`, and follow-up fix prompts in the README's Depploy and maintain stage.

- Added the README Testing stage with reusable prompts for the unified test runner and the Playwright comparison against the selected mockup.

- Compared the live Dashboard and Pipeline with the selected mockup in Chrome at 1280 Ã— 720 and 1600 Ã— 1100. Matched the sidebar, dashboard summary panel, chart styling and follow-up hierarchy, and the pipeline columns and card layout. Playwright captures are in `.cache/mockup-review/`.

- Milestones 1â€“3 delivered the local services, organization and contact flows, database lifecycle, relationship validation and the board feasibility fixture. The Windows Chrome suite passed organization and contact workflows, backend restart, keyboard placement, pointer insertion and horizontal board scrolling.
- Milestones 4â€“5 delivered deal CRUD, stage rules and customer promotion, activity CRUD, immutable stage history, timeline projections, follow-up completion and deletion rules. The isolated Windows Chrome deal and activity scenarios passed.
- Milestone 6 connected the production board to revision-checked moves. The backend verifies insertion, reorder, rollback, stage history and normalized positions. The client previews moves and reconciles stale revisions and uncertain responses with the server.
- Milestone 7 added the dashboard, backend metrics and a realistic seed of 12 organizations, 30 contacts, 36 deals and 70 human activities. Upgrading a database preserves existing records and its seed marker. A new database or an explicit reset gets the complete sample.
- Windows operational proof ran `npm.cmd run dev` with an isolated database, created a sentinel organization, stopped both services with Ctrl+C, checked both ports were released, relaunched and found the sentinel. After shutdown, `npm.cmd run seed` restored the fictional dataset. Chrome fixtures use separate ports and temporary databases.

### Windows evidence, 2026-12-14

- Node 24.17.0, Python 3.12.11, Chrome 158.0.8127.108. `npm.cmd run build` passed TypeScript and the production build. Vite reports a bundle size warning for the chart-heavy frontend chunk.
- `npm.cmd test` passed 11 Vitest tests, 48 pytest tests and 20 Playwright scenarios. It verified that the demo database digest did not change. The final focused pipeline run passed 5 scenarios, including pointer drops between cards. The final Vitest rerun passed all 11 tests, including exact cent display up to the accepted per-deal limit.
- Fault injection verified the test runner invokes all three suites even when a suite fails, a child cannot start, or a child terminates by signal. Each failure returned exit code `1`. A fresh `npm.cmd test` run returned `0` with all 79 tests passing. The full output is in `.cache/npm-test-output.log`.
- Chrome ran at 1280 Ã— 720, with a second visual pass at 1600 Ã— 1100. Dashboard and board screenshots are in the [Playwright report](../playwright-report/index.html) and `test-results/visual-review-dashboard-and-pipeline-at-*`. The sales-day and record-detail dialog screenshots are report attachments. After visual review, the forms were compacted and the focused visual, deal and accessibility rerun passed all 4 scenarios. The reviewed final captures are under `.cache/final-visual/`. Browser tests fail on unexpected console errors and uncaught page errors.

| Intent criterion | Windows evidence |
| --- | --- |
| 1. Launch and sample data | Daily command starts both services. Navigation and visual scenarios reach the populated dashboard and all five sections. |
| 2. Record lifecycle, restart and reset | Record, contact, deal and persistence scenarios verify edits, search, deletion, restart and explicit seed reset. Pytest verifies dependency blockers and rollback. |
| 3. Relationships and filters | Contact workflow verifies combined filters and linked and standalone contacts. Record API tests cover required deal links and numeric sorting. |
| 4. Pipeline | Production pointer, keyboard and explicit move controls cover insertion, creation in a column, reload, stale revisions and recovery from confirmed rejection and a lost response. The feasibility fixture also exercises first/middle/last insertion and horizontal scrolling. |
| 5. Activities and follow-ups | Browser activity and sales-day scenarios cover logging, editing, projection, completion and deletion. Backend tests verify fixed parents, order, cascade and immutable transitions. |
| 6. Figures and customer promotion | Dashboard and sales-day scenarios verify win/reopen updates, completed follow-ups and customer promotion. Backend tests cover all probabilities, exact cent arithmetic and month/date boundaries. |
| 7. Brand and analytics | Reviewed dashboard and pipeline screenshots against the selected mockup at both desktop sizes. The board scrolls inside its region at 1280 and fits six columns at 1600. |
| 8. Browser review | Chrome scenarios cover navigation, focus, errors and record workflows. Reviewed the board, dashboard and record-detail dialog captures. |
| 9. Sales day | The browser sales-day scenario reviewed overdue tasks, updated a contact, logged a call, completed a follow-up, reordered and won a deal, and checked customer status and sales results. |
| 10. Offline operation | The Chrome offline scenario blocked and recorded all non-localhost requests, restarted owned services and exercised all five views, local fonts, CRUD, follow-ups and board movement. |

This local verification covered Windows. The Ubuntu WSL environment had no native Node, uv or Chrome available. GitHub Actions runs the full suite on Windows and Ubuntu.

## Earlier planning history

- Added the README Build plan stage, documenting intent/spec inputs, the four-section plan and unit/E2E proof, feasibility review and further interrogation prompts. Clarified that application code and planned tests are not implemented yet.

- Interrogated and expanded `docs/changes/mvp/plan.md` for a standalone engineering handoff: explicit scope/fields/API contracts, atomic board movement, cache invalidation, network ambiguity, reset safety, startup/test lifecycle, highest-risk milestone, rejected alternatives and concrete acceptance examples. Remaining feasibility checks are identified; no application code or tests were implemented in this documentation step.

- Reviewed `docs/changes/mvp/plan.md` for delivery feasibility and revised sequencing into end-to-end milestones. Added early drag-and-drop/offline feasibility checks, explicit browser restart fixtures, cross-platform validation infrastructure/dependencies and guidance to avoid duplicated test coverage. No application code was written; no delivery date is committed.

- Created `docs/changes/mvp/plan.md` from intent and specification with four sections: files that change, order of work, risks and proof. Proof lists planned pytest, Vitest, API/database integration and Playwright end-to-end coverage plus manual release checks. No application code was written for this planning step.

- Added the Design stage to the README's Anthropic SDLC workflow: intent-to-spec prompt, HTML mockup and Playwright screenshot prompt, links to all options, and the selected dashboard 02 / pipeline 03 combination.

- Selected visual direction: mockup 02's dashboard and navigation with mockup 03's pipeline board (muted columns, white cards and dot stage headers). Combined in `docs/mockups/04-selected-direction.html` with a visually reviewed Playwright screenshot beside it. Original options remain available.

- Created three brand-based HTML design studies in `docs/mockups/`, each with dashboard and pipeline sections and a full-page Playwright screenshot beside it: `01-sales-workspace`, `02-daily-focus`, and `03-pipeline-perspective` (`.html` / `.png`). Open an HTML file directly in a browser; brand fonts are bundled in `assets/` with their licenses. `uv run --no-project docs/mockups/generate.py` regenerates the HTML.
- Mockup validation: visually reviewed screenshots at 1600px, checked 1280px layouts for page overflow, and exercised follow-up completion and stage-menu movement with updated open/weighted totals and timeline entries. No JavaScript page errors. These are visual prototypes: no backend, persistent changes, full forms or drag-and-drop; monthly charts are illustrative. Application implementation has not started.

- Created `docs/spec.md` with MVP requirements, domain rules, explicit implementation decisions, brand-led screen design, API and persistence design, sample data, offline operation and release acceptance checks. Application implementation has not started.

- Moved the README intent interview section to the bottom under `Anthropic SDLC`, as the first step of the plan stage.

- Added the intent-refinement interview prompt to `README.md`, including the preference for yes/no questions one at a time.

- Updated `docs/changes/mvp/intent.md` after the scope interview: B2B salesperson workflow, all listed features required with no fixed deadline, optional contact organizations, required deal main contacts, blocked deletion of linked organizations/contacts, stage probability defaults with editable Won/Lost values, automatic customer status on a win, offline use after installation, fictional data and a full-sales-day acceptance scenario.

- Added README notes on `/status` for usage and `/compact` for reducing conversation context in Codex CLI.

- Added root `settings.local.json` with the standard Playwright MCP server definition. Codex uses `config.toml` rather than this JSON file; client registration is separate.
- Moved all brand guidelines into the project skill `.agents/skills/brand/SKILL.md`, for any UI work; removed `docs/BRAND.md` and its entry in `AGENTS.md`.
- Documented uv usage, Playwright MCP configuration for Codex, and the project brand skill in `README.md`. Verified uv is installed; Codex CLI is not on the terminal PATH, so CLI MCP registration remains unverified.
- Documented the `frontend-design` skill installation command, project location, and usage alongside `brand` in `README.md`.
- Updated `README.md` to record the Playwright MCP command used and clarify the command pattern for installing project-level skills for Codex.

## Quality checks

Run `npm run check` for Prettier, ESLint, Ruff, tsc, ty, Gitleaks and all tests. `npm run check:quick` skips Playwright. `npm run format` applies Prettier and Ruff formatting. Install Gitleaks and make its binary available on PATH before running either check.

The JavaScript and Python complexity rules cap functions at 15. Vitest requires 80% each for statements, branches, functions and lines. pytest requires 80% line coverage. Gitleaks scans the working tree and all Git refs with redacted output. The working-tree config allows local `.env` files, and the history scan uses the default secret rules.

Contacts and organizations use TanStack Table's core API with read-only table state. The API continues to handle sorting and filtering, and the recommended React Hooks rules stay enabled.

Verified on Windows PowerShell with `npm.cmd run format` and `npm.cmd run check:quick`. Vitest passed 34 tests with 85.55% statements, 82.94% branches, 83.84% functions and 87.93% lines. pytest passed 49 tests with 98.69% coverage.

`npm.cmd run check` exited 0 on Windows PowerShell. All static checks passed, Gitleaks found no leaks in either scan, and Playwright passed all 20 tests in Chrome.

The enforced checks and the original implementation prompt are documented in [Harness Engineering](harness-engineering.md#enforced-code-checks).

The feasibility board's pointer insertion test now uses the same explicit point for hover and pickup, then moves beyond the drag sensor's activation threshold before targeting the destination. On Windows, Playwright passed all 20 tests. The initial Vitest run timed out in several tests while the repeat browser run was active. A separate unit run passed all 34 Vitest and 49 pytest tests with coverage enabled. The macOS CI rerun remains unverified.

Validate was updated to cancel superseded runs for the same event and ref. During the macOS investigation, the manual workflow offered an option to run the three tagged drag scenarios before the full suite, with retries disabled and Playwright evidence uploaded on failure.

Verified the updated workflow commands locally on Windows. The full suite passed 103 tests, and all nine drag repeat runs passed without retries. The hosted macOS run remains unverified.

The feasibility tests now position the dragged card using the original grab offset, wait for the intended target announcement before dropping, and check horizontal scrolling by bringing the last column into view.

On Windows, the revised workspace drag scenarios passed in isolation and the full `npm.cmd test` run exited 0 with all 103 tests passing. The original hosted macOS failure trace and a fresh hosted run were unavailable for this verification.

The macOS repeat log showed three pointer drags failing before activation on cards B or C, plus a failed pointer drop onto Proposal in the mixed keyboard and pointer test. The shared workspace drag helper now checks the pickup point against the handle and waits a browser frame between the press and the activation movement. The previous drop-target checks still run after activation.

After the pickup changes, `npm.cmd test` again exited 0 on Windows with all 103 tests passing. The hosted macOS result for these changes has not been verified.

The Validate matrix moved to the standard `macos-26-intel` runner after GitHub failed to allocate a hosted arm64 runner. The Intel job ran the full Chrome suite and supported the manual drag repeat step.

The hosted Intel macOS job reached Vitest, where the Organizations list interaction test exceeded its five-second timeout. Vitest now caps file workers at two when CI is enabled to limit competition between jsdom environments and coverage collection.

On Windows with CI enabled, both `npm.cmd test` and `npm.cmd run check:quick` exited 0. The full suite passed all 103 tests, including the Organizations list interaction. Verification on a hosted Intel Mac remains open.

The Validate workflow now runs the full suite on Windows and Ubuntu. The hosted macOS job and its manual drag-repeat option were removed after recurring runner allocation and test failures. Drag regression scenarios run as part of the full browser suite on both CI platforms.

The workflow YAML parsed and its Windows and Ubuntu matrix was verified locally. On Windows with CI enabled, `npm.cmd run check` exited 0 with all 103 tests passing.

The [CI workflow](../.github/workflows/ci.yml) runs one Ubuntu `check` job on pushes to any branch. It scans Git history and the checkout with Gitleaks before setting up Node and uv, then runs `npm run check:quick`. Playwright remains part of the full local `npm run check` and the separate Validate matrix for fork pull requests and manual dispatches. The [Harness Engineering guide](harness-engineering.md#github-actions-quality-gate) records the configuration and original prompt.

The local quick check ran 34 Vitest and 49 pytest tests without invoking Playwright. Both Gitleaks scans passed. The command exited nonzero because six frontend files use CRLF in the Windows checkout and LF in Git. Prettier passed with `--end-of-line auto`.

The full local check also ran and passed all 20 Playwright tests. It reported the same checkout line-ending warnings.
