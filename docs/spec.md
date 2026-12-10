# Accountable MVP specification

## Purpose and authority

This specification turns [intent.md](intent.md) into implementable requirements and a product and technical design. The intent controls scope, [TECH_STACK.md](TECH_STACK.md) controls technology, and the [brand skill](../.agents/skills/brand/SKILL.md) controls appearance and tone. This document describes the planned MVP, not implemented functionality.

The user is one salesperson at a small business selling to other businesses. Their daily loop is to review follow-ups, record interactions, maintain contacts and deals, move sales forward, and review results. Success means completing a full sales day with fictional data without returning to a spreadsheet.

All features in the intent are required. There is no fixed delivery deadline. The app runs on the user's own computer and uses fictional/course data. After initial installation, it must work entirely offline.

## Scope

The MVP includes Dashboard, Organizations, Contacts, Deals, and Pipeline; persistent CRUD; searchable and sortable tables; contact status filtering; activities and follow-ups; automatic stage history; dashboard calculations; realistic sample data; and a reset command.

Excluded: sign-in, user accounts, shared data, attribution to multiple users, remote deployment, dark mode, phone layouts, AI, email/calendar/phone integrations, currencies other than USD, reports outside the dashboard, tags, custom fields, editable pipeline stages, and import/export. Future ERP, Supabase and Render work does not enter this release.

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-01 | Launch at the dashboard with sample data on a new database. All five sections are reachable through persistent navigation. |
| FR-02 | Organization, contact and deal tables support search, heading-based sorting, create, edit, delete and navigation to a detail page. |
| FR-03 | Contacts support lead, qualified and customer filters, combined with search and sorting. A contact may have no organization. |
| FR-04 | Organization details show its fields, contacts and deals. Contact details show its fields, optional organization, linked deals and timeline. Deal details show its fields, organization, required main contact and timeline. |
| FR-05 | Deletion requires confirmation. Organization/contact deletion is blocked when dependent records exist, with counts and links explaining the blockers. |
| FR-06 | Every deal has a main contact, organization, fixed stage, USD value, probability and close date. Create and edit forms enforce validation. |
| FR-07 | The six-column pipeline supports drops anywhere within or across columns, including empty columns. Saved order survives refresh and restart. New deals can be created at a column's stage. |
| FR-08 | Every stage change resets probability to its stage default, creates history, updates dashboard/list/board data, and promotes the main contact to customer when entering Won. |
| FR-09 | Probability remains manually editable in every stage, including Won and Lost. Stage determines whether a deal is open or closed. |
| FR-10 | Notes, calls and emails can be logged, edited and deleted from contacts or deals. Optional follow-ups appear on the dashboard until completed. |
| FR-11 | Contact/deal timelines and dashboard recent activity show human activities and automatic stage changes, newest first. |
| FR-12 | Open deals past their expected close date stand out in both the deals table and pipeline. |
| FR-13 | Dashboard metrics and charts reflect persisted records and update after relevant changes without a manual page refresh. |
| FR-14 | Every successful mutation persists across browser refresh and application restart. Failed writes never appear as saved. |
| FR-15 | One command starts both services; one command restores sample data; one command runs the complete test suite. |

## Data design and validation

Use SQLite with SQLAlchemy Core tables and foreign keys. All entities have stable generated IDs and created/updated timestamps. Required text is trimmed and cannot be blank. Optional empty fields are stored consistently as null. Validate in the API even when the form already validates.

| Record | Fields and rules |
| --- | --- |
| Organization | Required name; optional website, industry, notes. Website, when present, must be an HTTP(S) URL. |
| Contact | Required name and status (`lead`, `qualified`, `customer`); optional email, phone, job title and organization ID. Validate email format when supplied; accept international phone formatting. |
| Deal | Required name, organization ID, main contact ID, stage, nonnegative USD value, probability from 0 to 100, expected close date; optional actual close date. Store money as integer cents. Store probability as a whole percentage. Persist an integer position within its stage. |
| Activity | Type (`note`, `call`, `email`), required description and occurred-at timestamp; exactly one primary parent, either contact ID or deal ID; optional follow-up date and completion timestamp. |
| Stage event | Deal ID, previous stage, new stage and timestamp. Generated by the application, read-only to the user, and separate from editable activities. |

Dates use ISO calendar dates; event timestamps are stored in UTC and displayed in the local computer's time zone. Business-day comparisons use the computer's local date. Avoid UTC conversion of date-only fields that would move them to another day.

### Stage rules

| Stage | Default probability | Classification |
| --- | --- | --- |
| New | 10% | Open |
| Qualified | 25% | Open |
| Proposal | 50% | Open |
| Negotiation | 75% | Open |
| Won | 100% | Closed, won |
| Lost | 0% | Closed, lost |

Creating a deal uses the selected stage's default unless the user explicitly supplies a probability. A real stage change always resets probability, including changes made through a form. Reordering within the same stage preserves probability and creates no stage event. Saving an unchanged stage creates no event.

Entering Won promotes the current main contact to customer. Reopening or losing that deal does not demote the contact. Promotion, probability reset, history and movement are committed in the same transaction.

### Explicit implementation decisions

These decisions fill gaps in the intent and may be revised without expanding scope:

- Deals require an organization, as implied by the deal fields. The main contact can be selected independently; do not silently assign or change a contact's organization.
- Keep expected and actual close dates separately. Entering Won or Lost sets actual close date to today unless a date is supplied. Reopening clears actual close date and retains expected close date. Closed-deal forms allow correcting actual close date.
- A deal-linked activity or stage event also appears in its current main contact's timeline. Direct contact activities remain contact-only. Each event appears once in dashboard recent activity. Changing a main contact changes where the deal's history is surfaced; the deal remains its source.
- Organization deletion is blocked by contacts or deals. Contact deletion is blocked by deals or direct activities. Generated timeline projections do not create extra dependencies.
- Confirming deal deletion removes its activities, follow-ups and stage events in the same transaction. The confirmation states this explicitly. Activity deletion removes its follow-up. Contact status promotions already made are not reversed.
- New deals append to the selected column. Moving through a detail form appends to the destination column. Only an actual board drop specifies an insertion point.

## Dashboard calculations

All calculations use the same domain rules in the backend. Aggregate money in cents; calculate weighted amounts before rounding the displayed total to cents. Format every monetary amount with `USD`, including axes, cards and tooltips.

| Display | Definition |
| --- | --- |
| Open pipeline | Sum of values for New, Qualified, Proposal and Negotiation. |
| Expected revenue | Sum of `value × probability / 100` for open deals only. Closed deals never contribute, even with manually overridden probabilities. |
| Monthly revenue won | Full value of deals currently Won, grouped by actual close month; not weighted by probability. |
| Monthly deals won | Count of deals currently Won, grouped by actual close month. |
| Late deal | Open stage and expected close date earlier than today. Today is not late. |
| Overdue follow-up | Incomplete follow-up with date earlier than today. |
| Upcoming follow-up | Incomplete follow-up dated today or later, nearest first. |
| Recent activity | Human activities by occurred-at time and stage events by event time, newest first, with ID as a stable tie-breaker. |

The monthly charts show the current month and preceding five calendar months, including zero-value months. The line chart shows revenue won; the bar chart shows deals won. The pipeline visual shows current open value by stage, in stage order, as a funnel-style sequence. Label it as the current pipeline; it is not a historical conversion-rate report.

The board header totals only open deals. Every column shows its deal count, face value and expected revenue contribution. Won/Lost columns show their face values and `USD 0` contribution to open expected revenue, with clear labels.

The dashboard displays overdue follow-ups first, followed by upcoming follow-ups, with links to their source and a completion action. Show ten recent events initially with a way to reveal more; do not hide remaining follow-ups behind an arbitrary cutoff. Deleting or changing source data recalculates the current dashboard; immutable historical reporting is outside scope.

## Interaction and visual design

### Shell and navigation

Use a desktop workspace with a quiet left navigation rail and a spacious main content area. Target laptop and desktop viewports from 1280 × 720 upward. Keep page-level actions aligned with the page title. Tables scroll within their region when needed; the six-column board scrolls horizontally instead of squeezing cards until unreadable. Direct detail URLs and browser refresh must work.

| Route | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Organization table and detail |
| `/contacts`, `/contacts/:id` | Contact table and detail |
| `/deals`, `/deals/:id` | Deal table and detail |
| `/pipeline` | Pipeline board |

Use one consistent create/edit dialog pattern with explicit Save and Cancel actions. On errors, preserve entered values and show errors beside their fields. Unsaved changes require confirmation before dismissal. Confirmation dialogs identify the record and deletion consequences. Detail links remain available from related records and activity items.

Tables use compact, readable rows, clear active sort indicators and a final actions column. Search is case-insensitive across relevant displayed identity fields: organization name/website/industry; contact name/email/organization; deal name/organization/main contact. Filters combine rather than replace one another. Provide distinct empty-database and no-search-results states, with Add or Clear search actions. Use stable sorting with ID as a tie-breaker.

### Dashboard composition

Selected visual reference: [combined mockup](mockups/04-selected-direction.html), using mockup 02's dashboard and navigation with mockup 03's pipeline board. The dashboard keeps its right-hand follow-up/activity column; the board uses muted column backgrounds, white deal cards and colored dot stage headers. The mockup is a visual reference; the functional requirements in this specification still apply.

Make the pipeline and sales outcomes the focal point, with follow-ups readily actionable. Use varied panel proportions rather than treating every item as an identical card.

```text
Navigation | Dashboard                         Add deal
           | Open pipeline / Expected revenue / Won this month
           | Revenue won: wide line chart | Deals won: bar chart
           | Current pipeline: stage-value visual
           | Follow-ups                   | Recent activity
```

Detail pages place identity and actions first, then a summary of editable fields and linked records. Contacts and deals place the timeline beside or below the summary, with an obvious Log activity action. Timeline items distinguish user activities from stage changes through labels and icons.

### Brand tokens

| Token | Value and use |
| --- | --- |
| Page | `#F0F4F5` |
| Panel | White, rounded, no outline |
| Ink | Midnight `#073B4C` |
| Primary | Sea Green `#06D6A0`, Midnight text |
| Secondary | Marigold `#FFC145`, Midnight text |
| Tertiary | Coral `#F78C6B`, Midnight text |
| Information | Cerulean `#118AB2`, white text |
| Alert | Raspberry `#EF476F`, white text |

Use Instrument Sans for headings and body, JetBrains Mono for numbers, code and identifiers, and Instrument Serif only for an occasional meaningful accent. Bundle font files and icons locally. No font CDN or remote asset is needed at runtime.

Use Sea Green, Marigold and Coral for the first three chart series or stage accents, then Cerulean and Raspberry. Any sixth stage uses a neutral Midnight treatment with its written label. Color does not replace stage names or status text. Darken Sea Green and Marigold for small text on light backgrounds and verify contrast. Use a restrained spacing scale (4, 8, 12, 16, 24, 32 pixels), 14–16 pixel body text and clear heading hierarchy. Panel rounding may vary with size; avoid repetitive decorative shadows.

No single-edge panel borders or page-top rules. Avoid excessive gradients. Write short sentence-case labels in plain business English, with no jargon, exclamation marks or promotional filler. Money always includes its currency. Late and overdue states combine an alert treatment with explicit text.

### Accessible interactions and feedback

All forms have labels, errors and keyboard operation. Dialogs manage focus and restore it on close. Actions have visible focus, and status is communicated with text as well as color. Charts provide numeric tooltips and an accessible textual summary. Respect reduced motion.

Pipeline dragging uses a maintained drag-and-drop library with pointer and keyboard support. Also expose a Move to stage action and within-column move up/down controls so drag is not the only way to operate the board. A successful move updates cards and figures immediately; if an optimistic update fails, restore the previous board and explain how to retry. Prevent overlapping moves from overwriting one another.

Loading, saving, empty, not-found and API-unavailable states are designed for every relevant screen. Disable duplicate submissions while saving. Report failure in context without losing edits; never claim that a failed mutation was saved.

## Technical design

React and TypeScript with Vite live in `frontend/`, as an npm workspace. FastAPI on Python 3.12 lives in `backend/`, with `pyproject.toml` and `uv.lock` at the repository root. Use uv for Python commands and dependencies. Follow the Node version guidance in TECH_STACK.md.

The frontend calls a versioned JSON API under `/api`. During development, Vite proxies these requests to FastAPI. Use maintained table, chart, server-state and drag-and-drop libraries rather than custom frameworks; select and lock exact versions during implementation. Domain rules and aggregate calculations belong in backend services shared by CRUD, board moves and dashboard endpoints.

### API outline

| Endpoint family | Behavior |
| --- | --- |
| `GET/POST /api/organizations`, `/contacts`, `/deals` | Lists and creation; lists accept search, sort and relevant filters. |
| `GET/PATCH/DELETE /api/{resource}/{id}` | Detail, update and deletion for the three CRM record types. |
| `GET /api/contacts/{id}/timeline`, `/api/deals/{id}/timeline` | Ordered activities and stage events with source links. |
| `POST /api/activities`, `PATCH/DELETE /api/activities/{id}` | Log, edit, delete and complete follow-ups. |
| `GET /api/pipeline` | Ordered stage columns and aggregate values. |
| `POST /api/deals/{id}/move` | Target stage and insertion index; returns saved order and affected aggregates. |
| `GET /api/dashboard` | Metrics, monthly series, current funnel, recent activity and follow-ups. |
| `GET /api/health` | Local service readiness. |

Use 201 for creation, 204 for successful deletion, 404 for missing records, 409 for dependency-blocked deletion or stale board state, and 422 for invalid input. Errors include a readable message and structured field errors or dependency details. All relationship IDs must reference existing records. A move transaction validates the board revision and returns a new revision; a conflict refreshes the board before retrying.

### Persistence and consistency

Store the application database at a documented repository-local path such as `data/accountable.sqlite3`, excluded from Git. Enable SQLite foreign-key enforcement. Use schema versioning and apply schema setup before serving requests. All database queries use SQLAlchemy Core expressions; no handwritten SQL.

Seed only a newly initialized database, not an existing database whose records the user deleted. Store an initialization marker independently of record counts. Stage updates and their side effects are atomic. Normalize positions for affected columns in one transaction so ordering is deterministic. All mutation paths, including detail forms and board moves, call the same stage-change logic.

After a mutation, refresh or update affected detail, list, board, timeline, follow-up and dashboard state. Do not retain contradictory client caches. The database is the durable source of truth.

### Local operation and sample data

- `npm run dev`: start backend and frontend together with cross-platform process orchestration; print the browser URL and stop both on exit.
- `npm run seed`: explicitly reset the local application database to the sample dataset. Document that it discards current demo changes.
- `npm test`: run frontend unit tests, backend unit tests and browser end-to-end tests, failing if any suite fails.

Document installation prerequisites and first-time dependency installation separately from the one-command daily launch in STATUS.md. Lock dependencies and install all runtime fonts/assets during setup. Runtime must not contact external services.

Use a repeatable fictional seed dataset with roughly 12 organizations, 30 contacts, 36 deals and 70 activities. Cover several industries, all statuses and stages, standalone contacts, late deals, upcoming and overdue follow-ups, completed follow-ups and realistic stage history. Distribute closed deals over the six chart months. Resolve dates relative to the seed date so a fresh reset remains useful; tests inject a fixed clock. Seed generation obeys the same relationship and stage rules as normal records.

## Validation and release acceptance

Use Vitest for frontend unit tests, pytest for backend tests and Playwright Test with installed Google Chrome for end-to-end tests in `e2e/`. Browser tests start their own services. All tests use a separate temporary database and never reset or mutate the user's demo database.

| Area | Required evidence |
| --- | --- |
| CRUD and relations | Create/edit/search/sort/delete each record type; filter contacts; save a standalone contact; reject a deal without a main contact; explain blocked deletions and test confirmed deal cascades. |
| Stage rules | Verify all six defaults, every-stage manual overrides, reset on stage change, no reset/history on reorder, automatic customer promotion and reopening behavior. |
| Pipeline | Drop at first/middle/last positions and into empty columns; reorder in place; persist order across reload/restart; create in a column; exercise keyboard alternatives and failed/stale moves. |
| Timelines and follow-ups | Add/edit/delete activities, complete follow-ups, verify projections and no duplicates, newest-first order and generated read-only history. |
| Calculations | Known-data checks for month boundaries, zero months, rounding, closed deals with overridden probabilities, due-today versus overdue, and late open deals. |
| Persistence and reset | Mutations survive reload and process restart; empty existing data stays empty; reset restores the complete sample dataset. |
| UI and failures | Inspect five sections, detail pages, dialogs, loading/empty/error states, readable charts, visible focus, brand treatment and preserved form input on failure. |
| Offline | After setup, disable external network access, launch the app and complete the daily workflow with local fonts/assets. |

Before release, run all suites and manually use a real browser as a salesperson: review overdue follow-ups, open a contact, log a call, schedule and complete follow-ups, create/edit linked records, advance and reorder deals, win a deal, verify customer status and dashboard changes, exercise deletion, refresh and restart. Check every screen visually and require no browser console errors. Verify launch/reset instructions on Mac, Linux and Windows before claiming cross-platform support. Record outcomes and remaining limitations in STATUS.md.

The MVP is complete only when this evidence satisfies all ten success criteria in intent.md. Passing automated tests alone is insufficient.
