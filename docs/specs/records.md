# Shared record behavior

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-02 | Organization, contact and deal tables support search, heading-based sorting, create, edit, delete and navigation to a detail page. |
| FR-04 | Organization details show its fields, contacts and deals. Contact details show its fields, optional organization, linked deals and timeline. Deal details show its fields, organization, required main contact and timeline. |
| FR-05 | Deletion requires confirmation. Organization/contact deletion is blocked when dependent records exist, with counts and links explaining the blockers. |

## Data design and validation

SQLite stores records in SQLAlchemy Core tables with foreign keys. Records have stable generated IDs. Organizations, contacts, deals and activities track creation and update timestamps. The API trims required text, rejects blank values, and stores empty optional text as null. Forms and the API validate inputs.

Dates use ISO calendar dates; event timestamps are stored in UTC and displayed in the local computer's time zone. Business-day comparisons use the computer's local date. Avoid UTC conversion of date-only fields that would move them to another day.

- Organization deletion is blocked by contacts or deals. Contact deletion is blocked by deals or direct activities. Generated timeline projections do not create extra dependencies.

## Tables, detail pages and dialogs

Create and edit dialogs have explicit Save and Cancel actions. They preserve entered values and show field errors when a save fails. Unsaved changes require confirmation before dismissal from the dialog. Deletion dialogs identify the record and its deletion consequences. Related records and activity items link to their detail pages.

Tables use compact, readable rows, active sort indicators and a final actions column. Search uses Unicode case folding across organization name, website and industry, contact name, email and organization, and deal name, organization and main contact. Filters combine with search and sorting. Empty tables distinguish between an empty database and no search results, with Add or Clear search actions. Sorting uses ID as a stable tie-breaker.

Detail pages place identity and actions first, then a summary of editable fields and linked records. Contacts and deals place the timeline beside or below the summary, with an obvious Log activity action. Timeline items distinguish user activities from stage changes through labels and icons.

## API

| Endpoint family | Behavior |
| --- | --- |
| `GET/POST /api/organizations`, `/api/contacts`, `/api/deals` | Lists and creation. Lists accept search, sort and relevant filters. |
| `GET/PATCH/DELETE /api/{resource}/{id}` | Detail, update and deletion for the three CRM record types. |

## Acceptance

| Area | Required evidence |
| --- | --- |
| CRUD and relations | Create/edit/search/sort/delete each record type; filter contacts; save a standalone contact; reject a deal without a main contact; explain blocked deletions and test confirmed deal cascades. |

## Related areas

See [organizations](organizations.md), [contacts](contacts.md), [deals](deals.md) and [activities](activities.md) for record-specific rules.
