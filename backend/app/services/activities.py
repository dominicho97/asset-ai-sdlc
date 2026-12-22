from datetime import UTC, datetime
from uuid import uuid4

from sqlalchemy import or_, select

from backend.app import clock
from backend.app.auth import SAMPLE_ACTOR
from backend.app.database import activities, contacts, deals, lock_reference
from backend.app.errors import Problem
from backend.app.services import deals as deal_service

projection = select(
    activities, contacts.c.name.label("contact_name"), deals.c.name.label("deal_name")
).select_from(
    activities.outerjoin(contacts, activities.c.contact_id == contacts.c.id).outerjoin(
        deals, activities.c.deal_id == deals.c.id
    )
)


def event(row):
    source = (
        {"resource": "deals", "id": row["deal_id"], "name": row["deal_name"]}
        if row["deal_id"]
        else {
            "resource": "contacts",
            "id": row["contact_id"],
            "name": row["contact_name"],
        }
    )
    return {**row, "kind": "activity", "source": source}


def get(conn, id, *, lock=False):
    statement = projection.where(activities.c.id == id)
    if lock:
        statement = statement.with_for_update(of=activities)
    row = conn.execute(statement).mappings().one_or_none()
    if row is None:
        raise Problem(404, "not_found", "Activity not found")
    return event(row)


def validate(field, message):
    return Problem(422, "validation", "Check the highlighted fields", {field: message})


def save(conn, body, current=None, *, actor=SAMPLE_ACTOR):
    changes = body.model_dump(exclude_unset=True)
    now = clock.now()
    occurred = changes.get("occurred_at")
    if occurred is not None:
        changes["occurred_at"] = occurred.astimezone(UTC).isoformat(
            timespec="microseconds"
        )
    due = changes.get("follow_up_date")
    if due is not None:
        changes["follow_up_date"] = due.isoformat()
    changes["updated_at"] = now
    changes.update(actor.attribution(new=current is None))

    if current is None:
        for field, table in (("contact_id", contacts), ("deal_id", deals)):
            parent = changes.get(field)
            if parent and not lock_reference(conn, table, parent):
                raise validate(field, "Select an existing record")
        id = str(uuid4())
        changes.setdefault("occurred_at", now)
        conn.execute(activities.insert().values(id=id, created_at=now, **changes))
    else:
        id = current["id"]
        completed = changes.pop("completed", None)
        effective_due = changes.get("follow_up_date", current["follow_up_date"])
        if completed and not effective_due:
            raise validate("completed", "Schedule a follow-up before completing it")
        if not effective_due or completed is False:
            changes["completed_at"] = None
        elif completed:
            changes["completed_at"] = current["completed_at"] or now
        conn.execute(activities.update().where(activities.c.id == id).values(**changes))
    return get(conn, id)


def contact_blockers(conn, id):
    return [
        {
            "resource": "contacts",
            "id": id,
            "name": row.description,
            "anchor": "timeline",
            "record_id": row.id,
        }
        for row in conn.execute(
            select(activities.c.id, activities.c.description).where(
                activities.c.contact_id == id
            )
        )
    ]


def newest(events):
    return sorted(
        events,
        key=lambda row: (datetime.fromisoformat(row["occurred_at"]), row["id"]),
        reverse=True,
    )


def timeline(conn, *, deal_ids, contact_id=None):
    condition = activities.c.deal_id.in_(deal_ids)
    if contact_id:
        condition = or_(condition, activities.c.contact_id == contact_id)
    rows = conn.execute(projection.where(condition)).mappings()
    return newest(
        [*(event(row) for row in rows), *deal_service.history(conn, deal_ids)]
    )
