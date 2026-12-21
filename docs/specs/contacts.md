# Contacts

[Product specification index](../spec.md)

## Functional requirements

| ID | Requirement |
| --- | --- |
| FR-03 | Contacts support lead, qualified and customer filters, combined with search and sorting. A contact may have no organization. |

## Fields

| Record | Fields and rules |
| --- | --- |
| Contact | Required name and status (`lead`, `qualified`, `customer`); optional email, phone, job title and organization ID. Validate email format when supplied; accept international phone formatting. |

## Routes

| Route | Screen |
| --- | --- |
| `/contacts`, `/contacts/:id` | Contact table and detail |

## Related areas

See [shared record behavior](records.md) for tables, detail pages and deletion rules, [activities](activities.md) for timelines, and [deals](deals.md) for customer promotion.
