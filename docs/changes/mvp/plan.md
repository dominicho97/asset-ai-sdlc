# Accountable MVP implementation plan

## Files that change

This is the historical MVP plan. Application files below were proposed additions unless marked as existing. The original scope is recorded in [intent.md](intent.md). The current product baseline is in [spec.md](../../spec.md), and the stack is in [TECH_STACK.md](../../TECH_STACK.md). The selected visual reference is [dashboard 02 with pipeline 03](../../mockups/04-selected-direction.html).

| Files | Purpose |
| --- | --- |
| `package.json`, `package-lock.json` | Root npm workspace; cross-platform `dev`, `seed`, and `test` commands and frontend/backend orchestration. |
| `pyproject.toml`, `uv.lock`, `.python-version` | Root Python 3.12 project, uv dependencies and pytest configuration. |
| `.gitignore` (existing) | Ignore application databases, test databases, generated builds, browser reports and local environments. |
| `scripts/dev.mjs`, `scripts/test.mjs`, `scripts/seed.mjs` | Start/stop services together, run all suites with failure propagation, and invoke the explicit demo reset through uv. Avoid shell-specific commands. |
| `backend/app/main.py`, `backend/app/config.py` | FastAPI startup, API registration, local database configuration and readiness. Bind the MVP to localhost. |
| `backend/app/database.py`, `backend/app/schema.py`, `backend/app/migrations.py` | SQLAlchemy Core engine, entity tables, foreign keys, schema versioning, initialization marker and transaction boundaries. |
| `backend/app/contracts.py`, `backend/app/api/` | Validated request/response models and routes for organizations, contacts, deals, activities, timelines, pipeline, dashboard and health. |
| `backend/app/services/records.py` | CRUD, searches, stable sorting, contact filtering, relationship validation, dependency reporting and transactional deletion. |
| `backend/app/services/deals.py`, `backend/app/services/pipeline.py` | Shared stage transitions, defaults, contact promotion, close dates, stage events, insertion/reordering and board revision conflicts. |
| `backend/app/services/activities.py`, `backend/app/services/dashboard.py`, `backend/app/clock.py` | Activities, timeline projections, follow-ups, authoritative aggregates and injectable local-date/UTC-time behavior. |
| `backend/app/seed.py` | Fictional sample generation, new-database initialization and explicit reset. |
| `backend/tests/conftest.py`, `backend/tests/test_*.py` | Isolated SQLite fixtures, fixed clock, unit tests and API/database integration tests listed under Proof. |
| `frontend/package.json`, `frontend/index.html`, `frontend/vite.config.ts`, `frontend/tsconfig*.json` | React/TypeScript Vite workspace, API proxy, build and Vitest setup. |
| `frontend/src/main.tsx`, `frontend/src/App.tsx`, `frontend/src/styles/` | Router, shared shell, brand tokens, light theme, typography and desktop layouts. |
| `frontend/public/fonts/` | Locally bundled Instrument Sans, Instrument Serif and JetBrains Mono with license files; reuse the licensed mockup assets. |
| `frontend/src/lib/api.ts`, `frontend/src/lib/contracts.ts`, `frontend/src/lib/queries.ts`, `frontend/src/lib/format.ts` | Typed API access, structured errors, server-state updates and USD/date formatting. |
| `frontend/src/components/` | Reusable tables, record dialogs, relationship selectors, deletion dialogs, timeline/activity forms, follow-up actions and loading/empty/error states. |
| `frontend/src/pages/DashboardPage.tsx`, `frontend/src/pages/PipelinePage.tsx` | Selected dashboard composition, charts, current-stage visual and accessible six-stage board. |
| `frontend/src/pages/OrganizationsPage.tsx`, `ContactsPage.tsx`, `DealsPage.tsx` and corresponding detail pages | Three searchable/sortable tables, contact status filtering, CRUD and linked detail navigation. All page paths are under `frontend/src/pages/`. |
| `frontend/src/**/*.test.ts`, `frontend/src/**/*.test.tsx`, `frontend/src/test/setup.ts` | Vitest behavior tests for formatting, forms, tables, dialogs, follow-ups and board feedback. |
| `playwright.config.ts`, `e2e/fixtures/`, `e2e/*.spec.ts` | Installed Google Chrome browser suite, isolated services/database, deterministic seed and failure artifacts. |
| `.github/workflows/validate.yml` | Cross-platform validation on Windows, macOS and Linux runners when GitHub Actions is available; explicitly install the chosen Node/Python/uv versions and Google Chrome during setup. |
| `docs/STATUS.md` (existing) | Setup, daily launch/reset/test instructions, completed milestones, validation results and remaining limitations. |

Runtime `data/accountable.sqlite3` is generated locally and never committed. Preserve intent, the specification, skills and original mockups as references; revise requirements documents only when a real clarification is needed. README changes are not needed for implementation.

### Implementation baseline for a new engineer

The repository currently contains documentation, skills and HTML mockups, not an application. Build a local, single-user B2B sales CRM using fictional data. All five sections and their behaviors below are required; there is no fixed deadline. Do not introduce authentication, multiple users, external integrations, AI, ERP, remote hosting, import/export, configurable stages, custom fields, dark mode, mobile layouts or currencies other than USD. The linked documents and mockup files are repository inputs; no conversation history is needed.

**Runtime and architecture.** Use React/TypeScript/Vite in the `frontend/` npm workspace and FastAPI/Python 3.12 under `backend/`, with root `pyproject.toml`/`uv.lock`. Use SQLAlchemy Core expressions, never handwritten SQL or ORM models. Follow TECH_STACK.md's Node requirement, select exact compatible dependency versions during milestone 1 and commit locks. Maintained table/chart/query/drag libraries remain implementation choices subject to the early feasibility gate. Keep backend domain services authoritative; do not copy business calculations into client components.

**Screens and navigation.** `/` is Dashboard; `/organizations`, `/contacts` and `/deals` are searchable/sortable tables; each has `/:id` detail routes; `/pipeline` is the board. All table rows have edit/delete actions and record links; heading clicks toggle ascending/descending order. Search is case-insensitive over organization name/website/industry, contact name/email/organization name, or deal name/organization/main-contact name. Contacts additionally filter by lead/qualified/customer. Filters combine. Organization details list its contacts/deals; contact details show optional organization, main-contact deals and timeline; deal details show organization, main contact and timeline.

**Records and storage contract.** Use UUID string IDs, `created_at`/`updated_at` UTC timestamps and snake_case API fields. Trim required text; reject blanks; normalize optional empty fields to null. Validate both forms and API. Do not enforce unique names or emails. Store money as nonnegative integer cents, exchanged as `value_cents`, with at most two decimal places accepted by the form. Reject out-of-range or non-integer probability input. These field names and UUID choice are implementation decisions filling gaps in the specification.

| Record | Fields beyond common ID/timestamps |
| --- | --- |
| Organization | Required `name`; nullable `website`, `industry`, `notes`. Website, when present, is HTTP(S). |
| Contact | Required `name`; `status` defaults to `lead`, restricted to `lead`, `qualified`, `customer`; nullable `email`, `phone`, `job_title`, `organization_id`. Validate supplied email format; preserve international phone formatting. |
| Deal | Required `name`, `organization_id`, `main_contact_id`, `value_cents`, `expected_close_date`; `stage` defaults to `new`; integer `probability` from 0 to 100; nullable `actual_close_date`; integer `position`. API stage values are `new`, `qualified`, `proposal`, `negotiation`, `won`, `lost`; display title case. |
| Activity | Required `type` (`note`, `call`, `email`), `description`; `occurred_at` defaults to now; exactly one non-null `contact_id` or `deal_id`; nullable `follow_up_date`, `completed_at`. |
| Stage event | `deal_id`, `from_stage`, `to_stage`, `occurred_at`; generated, immutable and excluded from activity write endpoints. |
| Application metadata | Schema version, seed-initialized marker and monotonic integer board revision, independent of entity counts. |

Contacts can be standalone. Deals require an existing organization and contact, but the contact need not belong to that organization. Never silently change that relationship. IDs referencing nonexistent records cause field-level 422 errors; missing resource URLs cause 404. Date-only fields use ISO `YYYY-MM-DD` without time-zone conversion. Store event times in UTC and display them in the computer's local zone. Backend local date supplies all due/late/month calculations; inject that clock in tests.

**Stage and close-date rules.** Defaults in order are New 10%, Qualified 25%, Proposal 50%, Negotiation 75%, Won 100%, Lost 0%. Creation uses the selected default unless probability was explicitly supplied. Creation directly into Won promotes the main contact; no fictitious stage-transition event is created on initial creation. Actual stage changes always reset probability, even if the same PATCH supplies an override; the form should explain that a manual override can be saved afterward. Same-stage saves and position-only moves preserve probability and produce no event. All stages permit manual overrides; Won/Lost remain closed regardless of their probability.

Entering a closed stage sets actual close date to supplied date or today; switching Won to Lost or vice versa counts as a new close transition. Reopening clears actual close date and keeps expected close date. Same-stage closed edits preserve actual close date unless explicitly corrected; open deals cannot retain an actual close date. Entering/creating Won promotes the main contact to customer atomically. Changing the main contact on a deal that remains Won also promotes the replacement contact; never demote the previous one automatically. A later manual contact-status edit is permitted and is not continuously overridden by reading a Won deal. Promotion triggers only on creation, transition into Won, or a main-contact change while Won.

**Activities, history and deletion.** An activity's primary parent is fixed after creation; type, description, occurred time and follow-up are editable. A deal activity or stage event also appears in the current main contact's timeline. Changing main contact changes this projection, not the original activity. Direct contact activities do not project onto its deals. Each event appears once in dashboard history, ordered by occurred time descending then ID descending. Complete a follow-up by setting completion to server now; repeating completion is idempotent. Allow reopening by clearing completion. Reject completion without a follow-up date; removing a follow-up clears completion.

Block organization deletion if contacts or deals depend on it; block contact deletion if deals or direct activities depend on it. Return blocker counts and record IDs/names so the UI can link to their detail pages (activity links go to the parent timeline). A dependency block makes no changes. Deal deletion cascades to its own activities/follow-ups/history and normalizes its stage positions. Activity deletion removes its follow-up. Neither deletion nor reopening reverses past customer promotions. The dialog must name cascade consequences, and cancellation must send no DELETE.

**Dashboard arithmetic.** Open stages are the first four only. Open pipeline is their summed face value. Expected revenue is the sum of open `value_cents × probability / 100`, rounded once at the final sum to integer cents using decimal half-up rounding. Closed columns contribute zero expected revenue regardless of overrides. Column face values include all their cards; board totals include only open columns. Won-month revenue is full value, not weighted, of currently Won deals grouped by actual close month; counts use those same deals. Show current month plus five preceding months, filling zeros. The line chart is revenue, the bar chart is deal count. Current pipeline visual is value by open stage, not historical conversion.

An open deal is late only when expected close date is before today. An incomplete dated follow-up is overdue before today; today and future dates are upcoming. Show overdue first (oldest due first), then upcoming (nearest first), with stable ID tie-breakers. Completed items disappear from the to-do list. Show all outstanding follow-ups, with scrolling if necessary. Recent activity initially shows ten events and has Show more. Every monetary label, including axes/tooltips, includes USD. Changes recalculate the current view; historical reporting snapshots are outside scope.

**Visual baseline.** Keep mockup 02's left navigation, analytics column and right-hand follow-up/activity column; use mockup 03's six muted board columns, white cards and colored dot headers. The combined HTML/PNG in `docs/mockups/04-selected-direction.*` is the concrete layout reference. Keep Dashboard and Pipeline as separate app routes, unlike the long combined mockup. Replace all illustrative numbers and prototype controls with real data and functionality. At 1280 × 720, scroll the board region horizontally rather than compressing cards.

Use page `#F0F4F5`, white rounded panels without outlines, Midnight ink `#073B4C`, Sea Green `#06D6A0`, Marigold `#FFC145`, Coral `#F78C6B`, Cerulean `#118AB2`, Raspberry `#EF476F`. First three accents use Midnight text; last two use white. Darken green/yellow when used as small foreground text and verify contrast. Follow that sequence for series/stages, using neutral Midnight for a sixth stage. Bundle Instrument Sans for headings/body, JetBrains Mono for numbers/identifiers and Instrument Serif for occasional accents, with licenses. Avoid single-edge panel borders, page-top rules and decorative gradient overuse. Plain sentence-case business English, short labels, no jargon or exclamation marks. Include visible focus, labeled inputs/errors, managed dialog focus, non-color status labels, chart text summaries and reduced-motion support. Preserve form input on failure; distinguish empty data, no matches, loading, saving, not found and unavailable API states.

### API and transaction handoff

Use `/api` as the fixed MVP API namespace; no separate version segment is required for this initial local release. All successful JSON responses use named objects rather than a mixture of bare arrays and envelopes.

| Request | Contract |
| --- | --- |
| `GET /api/health` | `{status: "ok"}` only after schema initialization succeeds. |
| `GET /api/{organizations,contacts,deals}` | Query `q`, `sort`, `direction=asc|desc`, plus contact `status`; return `{items: [...], total}`. No hidden server truncation. Default name ascending with ID ascending tie-breaker; whitelist sort keys from displayed fields, reject invalid keys with 422. Include linked name summaries needed by table rows. |
| `POST /api/{organizations,contacts,deals}` | Record fields above; 201 `{item}`. New deals append to selected stage. |
| `GET/PATCH /api/{resource}/{id}` | 200 `{item}`. Detail contains linked record summaries. PATCH distinguishes omitted fields from explicit null; null cannot clear a required field. |
| `DELETE /api/{resource}/{id}` | 204 on success, 409 dependency error when blocked. No partial deletion. Includes the three CRM resources and activities. |
| `POST /api/activities`, `PATCH /api/activities/{id}` | 201/200 `{item}`. PATCH accepts `completed: true|false` as a command mapped to `completed_at`; clients cannot manufacture completion timestamps. |
| `GET /api/contacts/{id}/timeline`, `GET /api/deals/{id}/timeline` | `{items}` with event ID, kind, occurred time, source record link and activity or transition data. Return full history at MVP scale. |
| `GET /api/pipeline` | `{revision, totals, columns}`; ordered columns contain stage, count, `value_cents`, `expected_revenue_cents` and ordered deal summaries. Totals have the same money fields, for open deals only. |
| `POST /api/deals/{id}/move` | `{stage, insertion_index, expected_revision}`; return the authoritative pipeline response after commit. Index is zero-based in the target column **after removing the moving card**; valid range 0 through remaining target length. Reject invalid indices with 422. |
| `GET /api/dashboard?recent_limit=10` | `{today, metrics, months, pipeline, follow_ups, recent_activity, recent_total}`. Metrics: `open_value_cents`, `expected_revenue_cents`, `won_this_month_cents`, `won_this_month_count`; months: six `{month, won_value_cents, won_count}` entries; pipeline: four open-stage aggregates; follow-ups and events include source links. Show more increases recent_limit; no duplicates. |

Error shape: `{error: {code, message, fields, dependencies}}`; `fields` maps field names to messages, `dependencies` lists resource/ID/name blockers, absent details use empty containers. Normalize FastAPI validation failures into this shape. Use 404 for missing target URLs, 409 for stale board revision or blocked deletion, 422 for invalid input, and a readable 500 for unexpected failures. Do not silently retry non-idempotent creates or moves after an uncertain network failure; refetch authoritative state and ask the user to retry deliberately.

**Atomic board algorithm.** Start one database transaction; compare-and-increment the stored revision conditionally against `expected_revision` before mutating positions, rolling back on mismatch. Load the card and ordered source/target columns, remove it, insert at the defined index, rewrite affected positions from zero, apply stage side effects if stage changed, then commit. Any failure rolls back revision, order, probability, promotion, dates and history together. A position-only no-op creates no history. Increment the same revision on deal creation, deletion and every deal PATCH (including value/probability changes) so a move cannot return stale totals; other CRUD uses ordinary single-user last-successful-write semantics. Do not allow direct client PATCH of position.

**Client updates.** Block overlapping board writes while a move is in flight. Snapshot board state, apply an optimistic move and derived column/header totals, then replace with the server response. Keep probability reset and closed-column exclusion identical to the server for this temporary display. On 409, refetch and explain that the board changed; on a confirmed rejected write restore the snapshot and offer retry. On timeout, disconnect or unexpected server failure, treat commit status as unknown, temporarily show the last confirmed board and refetch before enabling retry. Invalidate deals, relevant details, current/previous main-contact timelines and statuses, pipeline and dashboard after any deal mutation. Contact/organization changes invalidate relevant lists/details, selectors, linked summaries and dashboard activity labels. Activity mutations invalidate parent/projected timelines and dashboard. Refetch visible data on window focus to recover after another tab writes; no polling or WebSocket service is required. Never display a failed write as saved.

**Local services and resets.** Development defaults: frontend `127.0.0.1:5173`, backend `127.0.0.1:8000`, Vite proxy `/api` to backend. Allow test-only port overrides. Fail clearly if an application port is occupied; never kill unrelated processes. Root Node launch scripts start subprocesses without shell-specific syntax, wait for readiness with a timeout, stop the other service if one dies and clean up their own child process trees on interruption. Python starts through uv with dependencies already installed (`--no-sync` and offline execution). Initial setup installs npm dependencies, the locked uv environment and Google Chrome; it may require internet. Daily startup/reset/test must not download packages. Test-time Python execution uses the same root environment.

Set an absolute database path from repository root, not current working directory. Allow `ACCOUNTABLE_DB_PATH` override for disposable test databases; fixtures must reject the resolved default demo path. Before reset, stop the app using documented instructions; the reset command must also refuse if it detects the app owns the database through the shared local process lock. Reset rows/metadata and seed in one transaction using SQLAlchemy Core, not an unguarded file deletion. A reset failure leaves the prior dataset intact. Acquire/release the same lock for application lifetime; report stale-lock recovery instructions rather than guessing that an active process is safe to remove. A missing initialization marker seeds once; a newer unsupported schema version fails startup without resetting data.

Seed approximately 12 organizations, 30 contacts, 36 deals and 70 human activities, plus stage history. Cover all statuses/stages, standalone contacts, late deals, six months of closed outcomes, future closes, incomplete/complete and overdue/upcoming follow-ups. Build seed in each entity milestone; final counts are illustrative, category coverage is required. Inject a fixed clock in tests and use the local date on explicit reset. Never seed based on an empty organizations table alone.

## Order of work

The scope is feasible as a sequence of reviewed milestones, not as one uninterrupted build. There is no committed delivery date or measured implementation velocity. Estimate remaining work after the first working record flow and the pipeline integration; avoid promising a calendar date from this document alone. Each milestone includes its relevant unit/integration tests and a focused browser scenario, rather than postponing integration to the final step.

1. **Establish the workspace and prove the difficult dependencies.** Create root npm/uv projects, the frontend workspace, FastAPI health endpoint, local startup orchestration and isolated test configuration. Pin a supported runtime combination and maintained UI libraries. Before committing to the drag-and-drop library, prove cross-column and same-column insertion, empty-column drops, keyboard operation and horizontal scrolling in a small disposable fixture. Prove service shutdown and offline relaunch with installed dependencies, using locked uv execution without synchronization/network checks during daily startup. Exit when both services start, a real Chrome smoke test passes and the board interaction approach is demonstrated. This is a feasibility checkpoint, not a feature-complete board.

2. **Deliver the first persistent record flow.** Create the branded shell, routes, shared API client, schema/version initialization and organization API/table/detail/form. Bundle local fonts. Implement search, sorting, validation, error feedback, confirmation and refresh/restart persistence for organizations. Exit when a browser user can create, edit, find and delete an organization using the real API. Keep other navigation destinations explicitly incomplete during development. This milestone validates the frontend/backend contract before expanding it.

3. **Deliver contacts and relationships.** Extend the schema and UI with optional organization links, contact statuses, combined filtering and related detail navigation. Add dependency reporting and block organization deletion when contacts exist. Reuse dialog/table patterns proven in milestone 2. Exit when standalone and linked contacts work end to end and blocked/cancelled deletion paths are tested.

4. **Deliver deals and stage behavior.** Add required organization/main contact relationships, integer-cent values, editable probability, close dates and generated history. Centralize transitions, defaults and customer promotion in one transactional service, used first by deal forms and later by board moves. Add deal tables/details, late labels and dependency-aware deletion. Cover creation directly into Won/Lost in tests as well as later transitions, applying the selected stage's creation defaults and customer promotion for a newly Won deal. Exit when the full deal lifecycle works through forms and persists after restart.

5. **Deliver activities and follow-ups.** Implement note/call/email CRUD, contact/deal timeline projection and follow-up scheduling/completion. Add deal activity/history cascades and contact activity blockers. Initially show follow-up actions on the relevant detail pages; integrate the dashboard list in milestone 7. Exit when all activity types, generated history, source links, completion and deletion rules work in the browser without duplicate events.

6. **Deliver the integrated pipeline board.** Apply mockup 03's muted columns, white cards and colored dot headers within mockup 02's shell. Reuse the interaction proven in milestone 1 and stage rules proven in milestone 4. Implement arbitrary insertion, empty-column drops, same-column ordering, stage menus, move up/down and column-specific creation. Persist normalized positions and validate a board revision atomically. Define invalidation for every order-affecting mutation, including create/delete and form-based stage changes. Add totals and failure/conflict recovery. Exit when card order, stage, probability, contact status, history and totals agree across screens after movement, refresh and restart.

7. **Deliver the dashboard and complete sample data.** Implement backend aggregates and mockup 02's analytics area with its right-hand follow-up/activity column. Add open value, expected revenue and current-month wins; six-month line/bar charts including zero months; current pipeline visual; complete follow-ups and expandable recent activity. Build seed generation alongside each entity milestone, then complete the realistic dataset here using the same domain rules, relative dates and an independent initialization marker. Exit when all screens contain representative data, known-data calculations match, startup preserves intentionally empty data, explicit reset works and all relevant mutations update dashboard state without reload.

8. **Complete release evidence and operating instructions.** Finish remaining edge cases, the full sales-day scenario and visual checks at 1280 × 720 and larger sizes. Repeat offline tests after dependency installation with a cold browser cache. Verify cross-platform launch, child-process cleanup, reset and tests through the OS matrix established early, with manual checks where required. Record prerequisites separately from daily `npm run dev`, destructive demo reset `npm run seed`, and aggregate `npm test` in STATUS.md. Complete only when all ten intent success criteria have evidence; unavailable platform evidence remains an explicit delivery dependency.

Define the test-service restart fixture in milestone 1 so persistence and offline scenarios can stop and restart the backend while retaining its temporary database; the standard browser web-server lifecycle alone is insufficient. Run browser specs with isolated databases/ports, or serialize database-sharing specs for this MVP. Do not add a generic CRUD framework, a full migration platform, a custom chart engine or real-time multi-user infrastructure: small modules, versioned schema setup and maintained libraries meet the scope. Proposed filenames may be consolidated when that keeps responsibilities clear.

No sign-in, remote hosting, ERP or other excluded features enter these milestones. Cross-platform CI configuration is test infrastructure, not application deployment.

## Risks

### Interrogation: what could this change break?

There is no existing application behavior to regress, but the implementation can break the agreed product contract or local developer workflow. The highest-impact failures are data loss during seed/reset, partial stage transitions, incorrect revenue, and test processes touching demo data. The widest blast radius is a deal mutation: it can change card order, stage, probability, dates, contact status, two timelines, recent activity and dashboard totals. For every mutation, verify the client update rules above and the corresponding database transaction, not just the originating screen.

Preserve the course README, existing skills, font licenses and selected/original mockups. Do not treat generated screenshots or local databases as runtime dependencies. Root workspace setup must not rename those paths or replace existing documentation. Lock-file and Python-environment changes are expected; log the install prerequisites and exact commands so another engineer can reproduce them.

### Interrogation: which step is most risky?

**Milestone 6, the integrated pipeline board, is the largest delivery risk.** Correct arbitrary placement, keyboard operation, scrolling, stage side effects, stale revisions and optimistic rollback must all agree. A board that merely changes a column label is insufficient.

Reduce that risk at milestone 1 with the library feasibility fixture, and at milestone 4 with a tested stage service. Before polishing the board, prove the following integration sequence: reorder one card within a column without losing its probability override; move it into an empty Won column; verify exactly one transition event, customer promotion and removal from open totals; reload/restart; then send an old revision and verify no mutation. Do not proceed to dashboard polish until this sequence passes. If the drag library fails the fixture, replace the library before building the production board; do not remove arbitrary placement or keyboard access from scope.

The next highest risk is cross-platform/offline operation: it depends on environment access and process behavior, not UI completeness. Prove startup/cleanup early and run the OS matrix incrementally. An unavailable macOS/Linux runner is a documented missing release dependency, not a passing result.

### Interrogation: which alternatives were rejected?

| Alternative | Choice and reason |
| --- | --- |
| Build all backend endpoints before any real UI | Rejected because contract and usability errors emerge too late. Deliver organization, contact and deal flows end to end. |
| Browser localStorage or an in-memory backend | Rejected because durable linked records, transactions and restart persistence are core requirements. Use local SQLite. |
| Supabase, hosted database or account setup now | Deferred because this release must be single-user, local and offline. Preserve ordinary service boundaries without building future tenancy infrastructure. |
| Handwritten table/chart/drag frameworks | Rejected because maintained libraries reduce interaction and accessibility risk. Exact library versions are chosen and locked after the feasibility check, not inferred from a historical chat. |
| Stage menus only, or append-only cross-column dragging | Rejected because neither satisfies arbitrary card placement and reorder. Menus and up/down controls supplement real drag-and-drop. |
| Fractional ranking and real-time collaborative ordering | Deferred because transactional integer positions plus one board revision meet the small local dataset's needs with simpler tests. |
| Per-deal-only optimistic locking or no revision check | Rejected for board moves because another card's insertion changes target indices. A single atomic board revision detects the conflict. General multi-user record locking remains outside scope. |
| Pessimistic board rendering | Rejected for the normal movement path because immediate movement/totals are required. Optimistic board updates have bounded rollback; record forms may wait for server confirmation. |
| Client-only metrics and floating-point money | Rejected because different screens can disagree and rounding errors accumulate. Backend cents/decimal arithmetic supplies persisted truth; optimistic totals are temporary. |
| Copying deal activities into contact activity rows | Rejected because changing contacts and deleting events would create duplicates. Project them through the current main-contact relationship. |
| Full migration framework and generic CRUD abstraction at startup | Deferred because the initial schema and three record types need clear small modules, not an extensibility platform. Keep schema versions and explicit incremental changes; never silently wipe an older database. |
| Every input permutation in end-to-end tests | Rejected because it slows and destabilizes feedback. Cover domain permutations in pytest and representative real-browser workflows in Playwright. |
| Unlimited concurrent browser workers against one database | Rejected because reset/order interference makes results nondeterministic. Start with one worker and isolated temporary fixture resets; scale workers only with per-worker services/databases. |

### Follow-up review: remaining choices versus blockers

Exact package versions, component file splits and chart styling within the selected reference are routine implementation choices. They do not require new product decisions. Unknowns with delivery impact are availability of all OS runners and whether the selected drag library passes the early fixture. Resolve or record these before estimating release completion. For the reset lock, use a maintained cross-platform file-lock facility, add it through uv, and test process termination/stale ownership; do not build a PID-file locking protocol from scratch.

The additional API field names, rounding mode, no-transition event on creation, Won contact replacement behavior and reset locking above are explicit implementation defaults, not claims about decisions made during the user interview. If any conflicts with intent/spec are discovered, resolve the document conflict before implementing the affected behavior and record the reason in STATUS.md. Schema upgrades must be explicit, sequential and transactional, preserving records; if no migration is supplied for an existing version, fail startup with recovery instructions rather than reset or continue on a mismatched schema.

| Risk | Mitigation and evidence required |
| --- | --- |
| Stage logic differs between forms and board moves | One transactional service owns stage changes. Test both API paths for identical outcomes, including Won/Lost overrides, customer promotion and same-stage saves. |
| Card positions are lost or concurrent moves overwrite data | Normalize affected column positions atomically, validate a board revision and reject stale moves. Test insertion at every position, empty columns, refresh/restart and rapid successive moves. |
| Partial writes leave history, probability or contact status inconsistent | Keep related mutations in one transaction. Inject a failure and prove rollback leaves every related record unchanged. |
| Deletion removes unexpected data or leaves orphaned records | Enforce database foreign keys and explicit dependency rules. Show blocker counts/links; identify deal cascades in confirmation. Test cancelled, blocked and confirmed deletion paths. |
| Dashboard totals confuse closed-stage probabilities with open revenue | Classify by stage, not probability. Calculate centrally using integer cents and round weighted totals at the end. Test Won at 40%, Lost at 80% and multiple fractional-cent contributions. |
| Month boundaries, local dates or UTC conversion mark records incorrectly | Inject a clock, keep date-only values distinct from timestamps, and test today/yesterday, year rollover and local-midnight cases. |
| Client caches disagree after changes | Define affected query updates for each mutation. Browser tests move from board to detail, contact and dashboard and compare results without reloading. |
| A fresh seed looks good but later resets become stale or startup overwrites user changes | Relative-date fictional seed with a fixed test clock; independent initialization marker. Test startup on new, populated and intentionally empty databases. |
| Mockup appearance is mistaken for implemented behavior | Keep the chosen layout, replace illustrative data with real aggregates, and implement actual forms, persistence and drag-and-drop. Check functional requirements independently of screenshots. The selected mockup takes precedence over the earlier generic dashboard wireframe in spec.md. |
| Offline use fails because of fonts, icons, dependency downloads or remote requests | Bundle all runtime assets, install dependencies during setup and run with external traffic blocked while allowing localhost. Test a cold browser cache and an offline service restart. |
| Dragging is hard to use with a keyboard or narrow desktop | Use library keyboard support plus explicit stage and position controls; allow board-region horizontal scrolling. Inspect focus, announcements, card readability and clipped content. |
| Tests reset the user's database or depend on an already running app | Temporary per-suite paths and explicit test configuration; independent browser-service ports. Prove the demo database is unchanged by `npm test`. |
| One-command workflows break across operating systems | Use Node process orchestration with uv and avoid shell-specific environment syntax. Verify startup, child-process cleanup, reset and tests on all three supported operating systems; report platforms not yet exercised. |
| Full backend implementation delays feedback until late integration | Deliver organization, contact and deal flows through API and browser in successive milestones. Introduce aggregate endpoints when the dashboard needs them; run focused browser tests throughout. |
| Cross-platform evidence cannot be produced on the current Windows machine alone | Establish a Windows/macOS/Linux CI matrix early if repository access permits, or identify external machines/runners before release. Local Windows results cannot establish macOS/Linux support. |
| Offline startup invokes uv synchronization or runtime package installation | Resolve/install and lock dependencies during setup. Use installed tools and uv's no-sync/offline execution during normal launch; prove behavior after stopping and restarting services with external network unavailable. |
| The extensive proof list becomes repetitive or fragile | Put domain edge-case permutations in fast pytest tests; reserve browser tests for user workflows, drag geometry, persistence and cross-screen consistency. File names are organizational suggestions, not a requirement for separate fixtures or duplicate setup per case. |

## Proof

The following are planned tests, not tests already written or passed. Use pytest for Python, Vitest for frontend behavior and Playwright Test with installed Google Chrome for browser workflows. Database/API tests use disposable SQLite files with foreign keys enabled. All date-sensitive tests use a fixed clock; browser tests start their own frontend/backend and never reuse the demo database.

**Backend unit tests**

| Proposed file | Cases |
| --- | --- |
| `backend/tests/test_validation.py` | Blank required names/descriptions; invalid email/website; negative money; probability outside 0–100; invalid stage/status; exactly one activity parent; optional contact organization; required deal organization/main contact. |
| `backend/tests/test_stage_rules.py` | All six defaults; manual overrides in every stage; stage-change reset; same-stage save/reorder preserves override and creates no event; entering Won promotes the main contact; reopening does not demote; actual close-date defaults/corrections and reopening behavior. |
| `backend/tests/test_dashboard_math.py` | Known-value open and weighted totals; closed deals excluded despite overrides; round only after summing; full-value wins grouped by actual month; six months including zero months and year rollover; current-stage funnel order. |
| `backend/tests/test_dates.py` | Open late deals versus due-today/closed deals; overdue/upcoming/completed follow-ups; UTC timestamp display boundary versus local date-only semantics. |

**Backend API and database integration tests**

| Proposed file | Cases |
| --- | --- |
| `backend/tests/test_records_api.py` | CRUD round trips for each record; case-insensitive search; ascending/descending stable sort; combined contact filters; invalid/missing relationship IDs; 201/204/404/409/422 responses and structured errors. |
| `backend/tests/test_deletion.py` | Organization blocked by contacts/deals; contact blocked by direct activities/deals; informative dependencies; deal deletion removes its activities/follow-ups/history; no orphan rows or reversed customer promotion. |
| `backend/tests/test_pipeline.py` | Cross-column insertion first/middle/last; same-column reorder; empty-column insertion; creation/form movement appends; contiguous saved positions; board revision conflicts; transaction rollback; stage events appear once. |
| `backend/tests/test_activities.py` | Note/call/email CRUD, follow-up completion, newest-first ordering and stable ties; deal events projected to the current main contact; no duplicate dashboard events; stage history cannot be edited as an activity. |
| `backend/tests/test_persistence_seed.py` | New database seeded once; repeat startup retains edits; intentionally empty database stays empty; reset restores all sample categories; reopening the same database retains card order; test paths cannot resolve to the demo database. |

**Frontend unit and component tests**

| Proposed file | Cases |
| --- | --- |
| `frontend/src/lib/format.test.ts` | USD labels on money, percentages, missing optional values and local date-only formatting without day shifts. |
| `frontend/src/components/RecordForm.test.tsx` | Required/optional fields, accessible labels, inline server errors, retained input after failure, duplicate-submit prevention and unsaved-change dismissal. |
| `frontend/src/components/RecordTable.test.tsx` | Sort interaction, combined search/status filters, correct empty versus no-results actions and links to records. |
| `frontend/src/components/DeleteDialog.test.tsx` | Cancel sends no delete; blocker details and links; destructive consequences; focus trapping and restoration. |
| `frontend/src/components/Timeline.test.tsx`, `FollowUps.test.tsx` | Event type labels, read-only stage events, follow-up ordering/completion, source links and recoverable failed actions. |
| `frontend/src/pages/PipelinePage.test.tsx` | Accessible stage/position controls; late labels; optimistic update rollback; stale-board refresh; relevant cache updates and prevention of overlapping writes. Actual drag geometry belongs in browser tests. |
| `frontend/src/pages/DashboardPage.test.tsx` | Required chart/metric labels, accessible chart summaries, no false conversion-rate label, follow-up completion and loading/empty/error states. Do not duplicate backend arithmetic in the UI tests. |

**End-to-end tests**

| Proposed file | Browser scenarios and requirements proved |
| --- | --- |
| `e2e/navigation.spec.ts` | First launch opens a populated dashboard; all five sections and detail links work; direct URLs survive refresh. FR-01, FR-04. |
| `e2e/records.spec.ts` | Create, search, sort, edit and delete organizations/contacts/deals; contact status filter; standalone contact; rejected contactless deal; cancel deletion; blocked dependencies and confirmed deal cascade. FR-02–06. |
| `e2e/pipeline.spec.ts` | Pointer drops across and within columns at first/middle/last and into empty columns; keyboard movement and explicit alternatives; creation in a column; persisted ordering; refreshed deal probability/history; late labels; failed/stale moves recover correctly. FR-07–09, FR-12, FR-14. |
| `e2e/activities.spec.ts` | Log/edit/delete each activity type from contact and deal; schedule a follow-up; complete it from dashboard; verify timeline projection, newest-first order and generated stage events with no duplication. FR-10–11. |
| `e2e/dashboard.spec.ts` | Known seed metrics and six-month charts; win/reopen a deal, edit its value/probability and change a follow-up; verify immediate dashboard, board, list and contact updates and no closed-deal expected revenue. FR-08–09, FR-13. |
| `e2e/persistence.spec.ts` | Refresh then stop/restart the test backend using the same temporary database; verify edited records, follow-ups, history and exact card order; explicitly reset and recover sample data. FR-14–15. |
| `e2e/failures-accessibility.spec.ts` | API unavailable, failed save and failed move; retained inputs and restored state; missing records; empty/no-results screens; dialog focus, keyboard navigation, visible focus, chart summaries and reduced motion. FR-02, FR-07, FR-14. |
| `e2e/offline.spec.ts` | Block non-localhost requests with cold browser cache, restart services, navigate all screens and complete CRUD, follow-up and pipeline workflows; fonts/icons load locally with no external requests. FR-15 and intent success criterion 10. |
| `e2e/sales-day.spec.ts` | Review overdue work, open a contact, log a call, schedule/complete follow-ups, maintain records, reorder/advance/win deals, verify customer promotion and sales results without a spreadsheet. Intent success criterion 9. |

Browser scenarios fail on unexpected console errors and uncaught page errors. Capture screenshots and traces on failure. Separate fixtures prevent test-order dependence. `npm test` must run all suites and return a nonzero exit code for any failure; verify that no existing demo database changed. Check TypeScript compilation and the production frontend build as additional implementation checks.

Use a small deterministic fixture for exact dashboard arithmetic and a separate realistic seed for visual/sales-day coverage. Have the browser fixture manage service restarts explicitly, preserving its test database path and fixed clock; do not rely on manual process intervention. Use generous event-based waits rather than fixed sleeps for drag persistence and invalidation. Exercise representative end-to-end paths without reproducing every backend input permutation in Chrome.

### Concrete acceptance examples for the handoff

- **Insertion index:** New contains A, B, C. Moving A within New to index 2 yields B, C, A. Moving B from that result to an empty Qualified column at index 0 yields New C, A and Qualified B. All persisted positions start at zero without gaps. An old expected revision returns 409 and changes neither column nor revision.
- **Transition precedence:** A Proposal deal with a manual probability of 65 moves to Negotiation with probability 75 and exactly one stage event. A subsequent same-stage probability edit to 60 keeps its position and creates no stage event. A reorder keeps 60. A PATCH changing stage and probability together uses the destination default, as explained in the form.
- **Arithmetic:** New USD 100.01 at 10%, Qualified USD 200.00 at 25%, Won USD 300.00 at 40%, Lost USD 400.00 at 80% yields open value USD 300.01 and expected revenue USD 60.00. Only the Won deal contributes USD 300.00 to its actual-close month's revenue. Two open deals each worth USD 0.01 at 50% produce USD 0.01 expected in total, not USD 0.02.
- **Dates:** With local today fixed to 2026-12-10, an open deal expected on December 9 is late; one expected on December 10 is not. A December 9 incomplete follow-up is overdue, December 10 is upcoming, and completing either removes it from the list. Chart buckets are July through December 2026, even if some have zero wins.
- **Network ambiguity:** If a stage change commits but its response is lost, the client does not blindly repeat it. Refresh reveals the committed stage/history; retrying with the old revision cannot create another transition. No failed-response toast asserts that the persisted move was reversed before verifying the server state.
- **Reset safety:** While the app owns the database lock, reset refuses without modifying data. After shutdown, explicit reset restores the fictional dataset atomically. Injected seed failure leaves previous rows and metadata intact. Running the test command against isolated fixtures leaves a sentinel record in the demo database untouched.

Implement the network-ambiguity behavior carefully: restore the last confirmed board visually while refetching, display an uncertain-save state, then replace it with server truth. A confirmed validation failure can roll back immediately; a lost response cannot establish whether the write committed.

### Test harness and release evidence contract

Use one Chrome worker initially. The fixture creates a temporary directory, chooses unused test ports, starts both services with the absolute test database path and fixed clock, waits for health/frontend readiness, and resets fixture data between scenarios. Restart tests keep that same directory/path/clock and restart only the processes they own. On teardown, stop child processes before deleting the temporary directory, including on assertion failures. Any required test-clock override must be explicit test configuration, never a public production clock-setting API.

For `npm test`, run Vitest in non-watch mode, pytest through uv using the root environment, then Playwright; clean up on failure and propagate a nonzero exit. Install Chrome during initial setup/CI setup, not inside a browser test. No test may reuse a running developer server. Store failed screenshots/traces in ignored report directories, with CI artifacts uploaded when CI is available.

Milestone completion records in STATUS.md must state the milestone, commands executed, suite outcomes, browser/viewport, OS, evidence paths and remaining gaps. Mark planned tests as planned until executed. Release requires evidence for every intent criterion and all three supported operating systems; passing on Windows alone supports a Windows validation claim only. No timing estimate is a substitute for these exit conditions.

**Manual and operational proof**

- Visually compare dashboard and pipeline to the selected mockup at 1280 × 720 and 1600 × 1100. Inspect every other section, detail page and dialog for brand fonts/colors, readable USD values, clear late/overdue labels, whitespace, focus and clipping. A screenshot comparison does not replace checking usability.
- Complete the sales-day scenario in a real browser, inspect every screen and require no browser console errors. Record the browser, viewport, outcome and screenshots in STATUS.md or linked validation artifacts.
- On Windows, macOS and Linux, follow documented initial setup, launch with `npm run dev`, stop both services cleanly, relaunch with changes intact, reset with `npm run seed`, and run `npm test` without an app already running. State any platform still unverified.
- Record evidence against all ten intent success criteria: launch/sample data; CRUD/persistence/reset; relations/filters; board behavior; activities/follow-ups; correct live figures; branded design; real-browser review; a complete sales day; and offline operation. Any unmet criterion keeps the MVP incomplete.
