# Activities and follow-ups

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-10 | Notes, calls and emails can be logged, edited and deleted from contacts or deals. Optional follow-ups appear on the dashboard until completed. |
| FR-11 | Contact/deal timelines and dashboard recent activity show human activities and automatic stage changes, newest first. |

## Fields

| Record | Fields and rules |
| --- | --- |
| Activity | Type (`note`, `call`, `email`), required description and occurred-at timestamp; exactly one primary parent, either contact ID or deal ID; optional follow-up date and completion timestamp. |

## Timelines and follow-ups

- A deal-linked activity or stage event also appears in its current main contact's timeline. Direct contact activities remain contact-only. Each event appears once in dashboard recent activity. Changing a main contact changes where the deal's history is surfaced; the deal remains its source.
- Follow-ups can be completed from the dashboard or the source timeline. The timeline also allows reopening a completed follow-up. Removing the due date removes the follow-up.
- User activity entries in timelines and dashboard recent activity show who added them. Completing or reopening a follow-up updates the activity's last editor. See [attribution](records.md#attribution).

## API

| Endpoint family | Behavior |
| --- | --- |
| `GET /api/contacts/{id}/timeline`, `/api/deals/{id}/timeline` | Ordered activities and stage events with source links. |
| `POST /api/activities`, `PATCH/DELETE /api/activities/{id}` | Log, edit, delete and complete follow-ups. |

## Acceptance

| Area | Required evidence |
| --- | --- |
| Timelines and follow-ups | Add/edit/delete activities, complete follow-ups, verify projections and no duplicates, newest-first order and generated read-only history. |

## Related areas

See [deals](deals.md) for stage events and [dashboard](dashboard.md) for follow-ups and recent activity.
