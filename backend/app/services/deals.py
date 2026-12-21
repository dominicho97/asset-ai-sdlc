from uuid import uuid4

from sqlalchemy import func, select

from backend.app import clock
from backend.app.auth import SAMPLE_ACTOR
from backend.app.database import contacts, deals, organizations, settings, stage_events
from backend.app.errors import Problem

DEFAULTS = {
    "new": 10,
    "qualified": 25,
    "proposal": 50,
    "negotiation": 75,
    "won": 100,
    "lost": 0,
}
CLOSED = ("won", "lost")
projection = select(
    deals,
    organizations.c.name.label("organization_name"),
    contacts.c.name.label("main_contact_name"),
).select_from(
    deals.join(organizations, deals.c.organization_id == organizations.c.id).join(
        contacts, deals.c.main_contact_id == contacts.c.id
    )
)


def summarize(row):
    return {
        **row,
        "late": row["stage"] not in CLOSED
        and row["expected_close_date"] < clock.today().isoformat(),
    }


def get(conn, id):
    row = conn.execute(projection.where(deals.c.id == id)).mappings().one_or_none()
    if row is None:
        raise Problem(404, "not_found", "Deal not found")
    return summarize(row)


def related(conn, column, id):
    return [
        dict(row)
        for row in conn.execute(
            select(deals.c.id, deals.c.name)
            .where(column == id)
            .order_by(func.lower(deals.c.name), deals.c.id)
        ).mappings()
    ]


def increment_revision(conn, expected=None):
    query = settings.update().where(settings.c.key == "revision")
    if expected is not None:
        query = query.where(settings.c.value == expected)
    if not conn.execute(query.values(value=settings.c.value + 1)).rowcount:
        raise Problem(
            409,
            "stale_board",
            "The board changed. Review the current order before trying again.",
        )


def ordered_ids(conn, stage, *, exclude=None):
    query = select(deals.c.id).where(deals.c.stage == stage)
    if exclude is not None:
        query = query.where(deals.c.id != exclude)
    return list(conn.execute(query.order_by(deals.c.position, deals.c.id)).scalars())


def set_order(conn, ids):
    for position, id in enumerate(ids):
        conn.execute(deals.update().where(deals.c.id == id).values(position=position))


def save(
    conn, changes, current=None, position=None, *, timestamp=None, actor=SAMPLE_ACTOR
):
    changes = dict(changes)
    fields = {}
    for field, table in (
        ("organization_id", organizations),
        ("main_contact_id", contacts),
    ):
        if (
            field in changes
            and conn.scalar(select(table.c.id).where(table.c.id == changes[field]))
            is None
        ):
            fields[field] = "Select an existing record"
    if fields:
        raise Problem(422, "validation", "Check the highlighted fields", fields)

    before = current["stage"] if current else None
    stage = changes.get("stage", before or "new")
    transition = current is not None and before != stage
    id = current["id"] if current else str(uuid4())
    now = timestamp or clock.now()
    changes.update(stage=stage, updated_at=now)
    changes.update(actor.attribution(new=current is None))
    if transition or (not current and "probability" not in changes):
        changes["probability"] = DEFAULTS[stage]

    if stage not in CLOSED:
        changes["actual_close_date"] = None
    elif transition or not current:
        changes["actual_close_date"] = (
            changes.get("actual_close_date") or clock.today().isoformat()
        )
    elif "actual_close_date" in changes and changes["actual_close_date"] is None:
        raise Problem(
            422,
            "validation",
            "Check the highlighted fields",
            {"actual_close_date": "Enter a close date"},
        )

    if position is not None:
        changes["position"] = position
    elif transition or not current:
        changes["position"] = len(ordered_ids(conn, stage))

    if current:
        conn.execute(deals.update().where(deals.c.id == id).values(**changes))
    else:
        conn.execute(deals.insert().values(id=id, created_at=now, **changes))

    if transition:
        conn.execute(
            stage_events.insert().values(
                id=str(uuid4()),
                deal_id=id,
                from_stage=before,
                to_stage=stage,
                occurred_at=now,
            )
        )
        if position is None:
            set_order(conn, ordered_ids(conn, before))

    if stage == "won":
        old_contact = current["main_contact_id"] if current else None
        contact = changes.get("main_contact_id", old_contact)
        if before != "won" or contact != old_contact:
            conn.execute(
                contacts.update()
                .where(contacts.c.id == contact)
                .values(status="customer", updated_at=now, **actor.attribution())
            )
    return get(conn, id)


def history(conn, ids):
    rows = conn.execute(
        select(stage_events, deals.c.name.label("source_name"))
        .join(deals)
        .where(stage_events.c.deal_id.in_(ids))
    ).mappings()
    return sorted(
        (
            {
                **row,
                "kind": "stage",
                "source": {
                    "resource": "deals",
                    "id": row["deal_id"],
                    "name": row["source_name"],
                },
            }
            for row in rows
        ),
        key=lambda row: (row["occurred_at"], row["id"]),
        reverse=True,
    )
