# Dashboard

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-13 | Dashboard metrics and charts reflect persisted records and update after relevant changes without a manual page refresh. |

## Routes

| Route | Screen |
| --- | --- |
| `/` | Dashboard |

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

The dashboard displays overdue follow-ups first, followed by upcoming follow-ups. All incomplete follow-ups are available in a scrollable list with links to their source and a completion action. Recent activity starts with ten events and Show more loads another ten at a time. Deleting or changing source data recalculates the dashboard.

## Dashboard composition

The dashboard groups the three headline metrics in one panel and stacks the revenue chart, deal count chart and current pipeline below it. The right column contains follow-ups above recent activity.

The [selected mockup](../mockups/04-selected-direction.html) records the light-mode visual reference.

```text
Navigation | Dashboard                                   Add deal
           | Open pipeline / Expected revenue / Won this month | Follow-ups
           | Revenue won                                       | Recent activity
           | Deals won                                         |
           | Current pipeline                                  |
```

## API

| Endpoint family | Behavior |
| --- | --- |
| `GET /api/dashboard` | Metrics, monthly series, current funnel, recent activity and follow-ups. |

## Acceptance

| Area | Required evidence |
| --- | --- |
| Calculations | Known-data checks for month boundaries, zero months, rounding, closed deals with overridden probabilities, due-today versus overdue, and late open deals. |
