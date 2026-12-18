# Accountable product specification

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product and scope

Accountable is a local sales CRM for one salesperson at a small business selling to other businesses. The daily workflow is to review follow-ups, log interactions, maintain contacts and deals, advance sales, and review results. The application is intended for course and demo use with fictional data. It works offline after initial setup.

This specification defines the current product baseline. [TECH_STACK.md](TECH_STACK.md) documents the stack, the [brand guidelines](../.agents/skills/brand/SKILL.md) define appearance and tone, and [STATUS.md](STATUS.md) records setup and verification.

The five workspace sections are Dashboard, Organizations, Contacts, Deals, and Pipeline. They share persistent records, searchable and sortable tables, contact status filters, activities and follow-ups, and automatic deal stage history. The dashboard summarizes sales and daily work. A new database starts with sample data, which the reset command can restore.

Outside the current scope are sign-in, user accounts, shared data, attribution to multiple users, remote deployment, ERP, automatic matching of the device theme, phone layouts, AI, email/calendar/phone integrations, currencies other than USD, reports outside the dashboard, tags, custom fields, editable pipeline stages, and import/export.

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
| FR-16 | Switch between light and dark mode from the shared navigation rail on all five workspace sections and their detail routes. Default to light and restore the selected theme after reloads and browser restarts in the same profile. |

## Data design and validation

SQLite stores records in SQLAlchemy Core tables with foreign keys. Records have stable generated IDs. Organizations, contacts, deals and activities track creation and update timestamps. The API trims required text, rejects blank values, and stores empty optional text as null. Forms and the API validate inputs.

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

Creating a Won deal, moving a deal to Won, or changing the main contact of a Won deal promotes the current main contact to customer. Reopening, losing, or deleting a deal leaves the previous promotion in place. A later manual status edit is allowed. Promotion, probability reset, history and movement are committed in the same transaction when triggered by a stage change.

### Relationships and lifecycle

- Deals require an organization, as implied by the deal fields. The main contact can be selected independently; do not silently assign or change a contact's organization.
- Keep expected and actual close dates separately. Entering Won or Lost sets actual close date to today unless a date is supplied. Reopening clears actual close date and retains expected close date. Closed-deal forms allow correcting actual close date.
- A deal-linked activity or stage event also appears in its current main contact's timeline. Direct contact activities remain contact-only. Each event appears once in dashboard recent activity. Changing a main contact changes where the deal's history is surfaced; the deal remains its source.
- Organization deletion is blocked by contacts or deals. Contact deletion is blocked by deals or direct activities. Generated timeline projections do not create extra dependencies.
- Confirming deal deletion removes its activities, follow-ups and stage events in the same transaction. The confirmation states this explicitly. Activity deletion removes its follow-up. Contact status promotions already made are not reversed.
- New deals append to the selected column. A stage change from a detail form or a card's stage menu appends to the destination column. Drag-and-drop sets the insertion point, and the up/down controls move a card one position in its column.
- Follow-ups can be completed from the dashboard or the source timeline. The timeline also allows reopening a completed follow-up. Removing the due date removes the follow-up.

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

The monthly charts show the current month and preceding five calendar months, including zero-value months. The line chart shows revenue won and the bar chart shows deals won. The Current pipeline panel shows open value and deal count for each open stage in stage order.

The board header totals only open deals. Every column shows its deal count, face value and expected revenue contribution. Won/Lost columns show their face values and `USD 0` contribution to open expected revenue, with clear labels.

The dashboard displays overdue follow-ups first, followed by upcoming follow-ups. All incomplete follow-ups are available in a scrollable list with links to their source and a completion action. Recent activity starts with ten events and Show more loads another ten at a time. Deleting or changing source data recalculates the dashboard.

## Interaction and visual design

### Shell and navigation

The workspace has a fixed left navigation rail and a main content area, designed for desktop viewports from 1280 × 720 upward. The rail includes a keyboard-operable dark mode toggle with an accessible label, visible focus and a programmatically exposed state. Switching applies the theme immediately on the current page and preserves the current route. The theme applies to charts and tooltips, dialogs, status messages, and loading, empty and error states. Light mode preserves the existing design apart from the toggle and darker tooltip text on the Dashboard’s Deals won chart for readability. Page-level actions sit beside the page title. The six-column board scrolls horizontally within its own region when needed. Detail routes support direct URLs and browser refresh.

| Route | Screen |
| --- | --- |
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Organization table and detail |
| `/contacts`, `/contacts/:id` | Contact table and detail |
| `/deals`, `/deals/:id` | Deal table and detail |
| `/pipeline` | Pipeline board |

`/feasibility` is a light-mode development fixture for board interactions. It uses fictional cards held in memory.

Create and edit dialogs have explicit Save and Cancel actions. They preserve entered values and show field errors when a save fails. Unsaved changes require confirmation before dismissal from the dialog. Deletion dialogs identify the record and its deletion consequences. Related records and activity items link to their detail pages.

Tables use compact, readable rows, active sort indicators and a final actions column. Search uses Unicode case folding across organization name, website and industry, contact name, email and organization, and deal name, organization and main contact. Filters combine with search and sorting. Empty tables distinguish between an empty database and no search results, with Add or Clear search actions. Sorting uses ID as a stable tie-breaker.

### Dashboard composition

The dashboard groups the three headline metrics in one panel and stacks the revenue chart, deal count chart and current pipeline below it. The right column contains follow-ups above recent activity. The pipeline board uses muted columns, theme-colored deal card surfaces and colored stage dots. Cards show the deal, organization, main contact, amount, close date and probability. The [selected mockup](mockups/04-selected-direction.html) records the light-mode visual reference.

```text
Navigation | Dashboard                                   Add deal
           | Open pipeline / Expected revenue / Won this month | Follow-ups
           | Revenue won                                       | Recent activity
           | Deals won                                         |
           | Current pipeline                                  |
```

Detail pages place identity and actions first, then a summary of editable fields and linked records. Contacts and deals place the timeline beside or below the summary, with an obvious Log activity action. Timeline items distinguish user activities from stage changes through labels and icons.

### Brand tokens

| Token | Value and use |
| --- | --- |
| Page | Light `#F0F4F5`. Dark `#04232E`. |
| Panel and card surfaces | White in light mode and black in dark mode. Panels are rounded with no outline. |
| Ink | Midnight `#073B4C` in light mode and Sea Mist `#CDD8DB` in dark mode. |
| Primary | Sea Green `#06D6A0`, Midnight text |
| Secondary | Marigold `#FFC145`, Midnight text |
| Tertiary | Coral `#F78C6B`, Midnight text |
| Information | Cerulean `#118AB2`, white text |
| Alert | Raspberry `#EF476F`, white text |

Use Instrument Sans for headings and body, JetBrains Mono for numbers, code and identifiers, and Instrument Serif only for an occasional meaningful accent. Bundle font files and icons locally. No font CDN or remote asset is needed at runtime.

Use Sea Green, Marigold and Coral for the first three chart series or stage accents, then Cerulean and Raspberry. The sixth stage uses a neutral Midnight treatment in light mode and a readable neutral treatment in dark mode, with its written label in both. Color does not replace stage names or status text. Darken Sea Green and Marigold for small text on light backgrounds and lighten them on dark backgrounds. Verify text contrast against the rendered background in each theme, including chart labels, tooltips, dialogs and messages. Centralize color values in theme tokens so components use the same semantic colors across the workspace. Use a restrained spacing scale (4, 8, 12, 16, 24, 32 pixels), 14–16 pixel body text and clear heading hierarchy. Panel rounding may vary with size; avoid repetitive decorative shadows.

No single-edge panel borders or page-top rules. Avoid excessive gradients. Write short sentence-case labels in plain business English, with no jargon, exclamation marks or promotional filler. Money always includes its currency. Late and overdue states combine an alert treatment with explicit text.

### Accessible interactions and feedback

All forms have labels, errors and keyboard operation. Dialogs manage focus and restore it on close. Actions have visible focus, and status is communicated with text as well as color. Charts provide numeric tooltips and an accessible textual summary. Respect reduced motion.

Pipeline dragging uses a maintained drag-and-drop library with pointer and keyboard support. Also expose a Move to stage action and within-column move up/down controls so drag is not the only way to operate the board. A successful move updates cards and figures immediately; if an optimistic update fails, restore the previous board and explain how to retry. Prevent overlapping moves from overwriting one another.

Loading, saving, empty, not-found and API-unavailable states are designed for every relevant screen. Disable duplicate submissions while saving. Report failure in context without losing edits; never claim that a failed mutation was saved.

## Technical design

React and TypeScript with Vite live in `frontend/`, as an npm workspace. FastAPI on Python 3.12 lives in `backend/`, with `pyproject.toml` and `uv.lock` at the repository root. Use uv for Python commands and dependencies. Follow the Node version guidance in TECH_STACK.md.

The frontend calls a JSON API under `/api`. During development, Vite proxies these requests to FastAPI. The UI uses TanStack Table, TanStack Query, Recharts and dnd-kit, with versions locked in the repository. Backend services share domain rules and aggregate calculations across record CRUD, board moves and dashboard endpoints.

### API outline

| Endpoint family | Behavior |
| --- | --- |
| `GET/POST /api/organizations`, `/api/contacts`, `/api/deals` | Lists and creation. Lists accept search, sort and relevant filters. |
| `GET/PATCH/DELETE /api/{resource}/{id}` | Detail, update and deletion for the three CRM record types. |
| `GET /api/contacts/{id}/timeline`, `/api/deals/{id}/timeline` | Ordered activities and stage events with source links. |
| `POST /api/activities`, `PATCH/DELETE /api/activities/{id}` | Log, edit, delete and complete follow-ups. |
| `GET /api/pipeline` | Ordered stage columns and aggregate values. |
| `POST /api/deals/{id}/move` | Target stage and insertion index; returns saved order and affected aggregates. |
| `GET /api/dashboard` | Metrics, monthly series, current funnel, recent activity and follow-ups. |
| `GET /api/health` | Local service readiness. |

Use 201 for creation, 204 for successful deletion, 404 for missing records, 409 for dependency-blocked deletion or stale board state, and 422 for invalid input. Errors include a readable message and structured field errors or dependency details. All relationship IDs must reference existing records. A move transaction validates the board revision and returns a new revision; a conflict refreshes the board before retrying.

Deal values are nonnegative integer cents up to JavaScript's maximum safe integer. Aggregate amounts that exceed that limit are serialized as decimal strings. Totals and revenue chart tooltips preserve exact cents.

### Persistence and consistency

The application stores data in `data/accountable.sqlite3` by default, outside Git tracking. `ACCOUNTABLE_DB_PATH` supports an absolute override. SQLite enforces foreign keys and applies schema setup before the API serves requests. Queries use SQLAlchemy Core expressions.

Seed only a newly initialized database, not an existing database whose records the user deleted. Store an initialization marker independently of record counts. Stage updates and their side effects are atomic. Normalize positions for affected columns in one transaction so ordering is deterministic. All mutation paths, including detail forms and board moves, call the same stage-change logic.

After a mutation, refresh or update affected detail, list, board, timeline, follow-up and dashboard state. Do not retain contradictory client caches. The database is the durable source of truth.

### Local operation and sample data

- `npm run dev` starts the backend and frontend together at `http://127.0.0.1:8000` and `http://127.0.0.1:5173`. It prints the frontend URL and stops both on exit.
- `npm run seed` replaces the local dataset with the fictional sample data in one transaction. It refuses to run while the app holds the database lock.
- `npm test` runs the frontend, backend and browser suites, continues after suite failures, and exits nonzero if any suite fails.
- `npm run build` type-checks and builds the frontend for production.

Installation prerequisites and setup commands are in [STATUS.md](STATUS.md). First-time dependency installation requires internet access. Daily app operation uses installed dependencies and locally bundled fonts and assets.

Use a repeatable fictional seed dataset with roughly 12 organizations, 30 contacts, 36 deals and 70 activities. Cover several industries, all statuses and stages, standalone contacts, late deals, upcoming and overdue follow-ups, completed follow-ups and realistic stage history. Distribute closed deals over the six chart months. Resolve dates relative to the seed date so a fresh reset remains useful; tests inject a fixed clock. Seed generation obeys the same relationship and stage rules as normal records.

## Validation and release acceptance

Vitest covers frontend unit tests, pytest covers backend tests, and Playwright Test runs the end-to-end suite in `e2e/` with installed Google Chrome. Browser tests start their own services. Backend and browser tests use temporary databases separate from the demo database.

| Area | Required evidence |
| --- | --- |
| CRUD and relations | Create/edit/search/sort/delete each record type; filter contacts; save a standalone contact; reject a deal without a main contact; explain blocked deletions and test confirmed deal cascades. |
| Stage rules | Verify all six defaults, every-stage manual overrides, reset on stage change, no reset/history on reorder, automatic customer promotion and reopening behavior. |
| Pipeline | Drop at first/middle/last positions and into empty columns; reorder in place; persist order across reload/restart; create in a column; exercise keyboard alternatives and failed/stale moves. |
| Timelines and follow-ups | Add/edit/delete activities, complete follow-ups, verify projections and no duplicates, newest-first order and generated read-only history. |
| Calculations | Known-data checks for month boundaries, zero months, rounding, closed deals with overridden probabilities, due-today versus overdue, and late open deals. |
| Persistence and reset | Mutations survive reload and process restart; empty existing data stays empty; reset restores the complete sample dataset. |
| UI and failures | Inspect five sections, detail pages, dialogs, loading/empty/error states, readable charts, visible focus, brand treatment and preserved form input on failure. |
| Dark mode | Pass `npm run check`. Add an end-to-end test that switches themes and verifies the choice after reload. Review the shared toggle and themed surfaces across the workspace, verify persistence after a browser restart in the same profile, and save Dashboard and Pipeline screenshots in both themes under `docs/changes/dark-mode/`. |
| Offline | After setup, disable external network access, launch the app and complete the daily workflow with local fonts/assets. |

Before release, run all suites and manually use a real browser as a salesperson: review overdue follow-ups, open a contact, log a call, schedule and complete follow-ups, create/edit linked records, advance and reorder deals, win a deal, verify customer status and dashboard changes, exercise deletion, refresh and restart. Check every screen visually and require no browser console errors. Verify launch/reset instructions on Mac, Linux and Windows before claiming cross-platform support. Record outcomes and remaining limitations in STATUS.md.
