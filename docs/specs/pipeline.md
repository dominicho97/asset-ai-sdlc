# Pipeline

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-07 | The six-column pipeline supports drops anywhere within or across columns, including empty columns. Saved order survives refresh and restart. New deals can be created at a column's stage. |

## Routes

| Route | Screen |
| --- | --- |
| `/pipeline` | Pipeline board |

`/feasibility` is a signed-in, light-mode development fixture for board interactions. It uses fictional cards held in memory.

## Board interactions

The pipeline board uses muted columns, theme-colored deal card surfaces and colored stage dots. Cards show the deal, organization, main contact, amount, close date and probability.

The board header totals only open deals. Every column shows its deal count, face value and expected revenue contribution. Won/Lost columns show their face values and `USD 0` contribution to open expected revenue, with clear labels.

- New deals append to the selected column. A stage change from a detail form or a card's stage menu appends to the destination column. Drag-and-drop sets the insertion point, and the up/down controls move a card one position in its column.

Pipeline dragging uses a maintained drag-and-drop library with pointer and keyboard support. Also expose a Move to stage action and within-column move up/down controls so drag is not the only way to operate the board. A successful move updates cards and figures immediately; if an optimistic update fails, restore the previous board and explain how to retry. Prevent overlapping moves from overwriting one another.

## API

| Endpoint family | Behavior |
| --- | --- |
| `GET /api/pipeline` | Ordered stage columns and aggregate values. |
| `POST /api/deals/{id}/move` | Target stage and insertion index; returns saved order and affected aggregates. |

## Acceptance

| Area | Required evidence |
| --- | --- |
| Pipeline | Drop at first/middle/last positions and into empty columns; reorder in place; persist order across reload/restart; create in a column; exercise keyboard alternatives and failed/stale moves. |

## Related areas

See [deals](deals.md) for shared stage rules and [dashboard](dashboard.md) for calculation definitions.
