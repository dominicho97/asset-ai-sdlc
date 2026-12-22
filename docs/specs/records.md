# Shared record behavior

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-02 | Organization, contact and deal tables support search, heading-based sorting, create, edit, delete and navigation to a detail page. |
| FR-04 | Organization details show its fields, contacts and deals. Contact details show its fields, optional organization, linked deals and timeline. Deal details show its fields, organization, required main contact and timeline. |
| FR-05 | Deletion requires confirmation. Organization/contact deletion is blocked when dependent records exist, with counts and links explaining the blockers. |
| FR-19 | Search the shared workspace by part of an organization, contact or deal name, regardless of case, and open the matching record. |
| FR-20 | Organizations, contacts, deals and activities record who added them and who last changed them. The record or activity shows who added it. |

## Data design and validation

Supabase Postgres stores records in SQLAlchemy Core tables with foreign keys. Tests use isolated SQLite databases. Records have stable generated IDs. Organizations, contacts, deals and activities track creation and update timestamps. The API trims required text, rejects blank values, and stores empty optional text as null. Forms and the API validate inputs.

Dates use ISO calendar dates; event timestamps are stored in UTC and displayed in the local computer's time zone. Business-day comparisons use the computer's local date. Avoid UTC conversion of date-only fields that would move them to another day.

- Organization deletion is blocked by contacts or deals. Contact deletion is blocked by deals or direct activities. Generated timeline projections do not create extra dependencies.

## Tables, detail pages and dialogs

Create and edit dialogs have explicit Save and Cancel actions. They preserve entered values and show field errors when a save fails. Unsaved changes require confirmation before dismissal from the dialog. Deletion dialogs identify the record and its deletion consequences. Related records and activity items link to their detail pages.

Tables use compact, readable rows, active sort indicators and a final actions column. Search uses Unicode case folding across organization name, website and industry, contact name, email and organization, and deal name, organization and main contact. Filters combine with search and sorting. Empty tables distinguish between an empty database and no search results, with Add or Clear search actions. Sorting uses ID as a stable tie-breaker.

Detail pages place identity and actions first, then a summary of editable fields and linked records. Contacts and deals place the timeline beside or below the summary, with an obvious Log activity action. Timeline items distinguish user activities from stage changes through labels and icons.

## Workspace search

The top bar has a **Search records** field across all five sections and their detail routes. Search matches a substring of the record name using Unicode case folding with the same results on SQLite and Postgres. Workspace results are independent of any active table filter. Each result shows its name and record type and links directly to the detail page. An empty query shows no results. A search with no matches shows **No records found**. Support keyboard navigation and selection, keep the highlighted result visible within the list, and report a failed search in context.

## Attribution

Store the verified user's stable ID as both creator and last editor on creation. Updates preserve the creator and record the actor who made the change, including moves, changes to follow-ups and contact status promotions triggered by a deal. An automatic stage event remains a separate read-only history entry.

Show **Added by** on organization, contact and deal detail pages and on user activity entries. Use the creator's display name, with email as the fallback. Preserve a readable attribution label if the account is later removed. Seeded records and activities show **Sample data** as the creator. Editing a seeded item records the signed-in user as last editor and retains its sample-data attribution.

## API

| Endpoint family | Behavior |
| --- | --- |
| `GET/POST /api/organizations`, `/api/contacts`, `/api/deals` | Lists and creation. Lists accept search, sort and relevant filters. |
| `GET/PATCH/DELETE /api/{resource}/{id}` | Detail, update and deletion for the three CRM record types. |
| `GET /api/search` | Finds organizations, contacts and deals by name. Returns the name, record type and ID for each match. |

## Acceptance

| Area | Required evidence |
| --- | --- |
| CRUD and relations | Create/edit/search/sort/delete each record type; filter contacts; save a standalone contact; reject a deal without a main contact; explain blocked deletions and test confirmed deal cascades. |
| Workspace search | Find an organization, a contact and a deal by a mixed-case name substring and open their detail pages. Verify the same case-folding semantics for both databases. |
| Attribution | Create each record type and an activity as one user and edit them as another. Verify creator display, last editor and seeded attribution. |

## Related areas

See [organizations](organizations.md), [contacts](contacts.md), [deals](deals.md) and [activities](activities.md) for record-specific rules.
