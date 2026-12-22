from datetime import UTC, datetime
from typing import Literal
from uuid import uuid4

from fastapi import APIRouter, Query, Request, Response
from sqlalchemy import delete, func, select

from backend.app.contracts import Contact, ContactPatch
from backend.app.database import (
    contacts,
    deals,
    lock_reference,
    matches_text,
    organizations,
)
from backend.app.errors import Problem
from backend.app.services import activities
from backend.app.services import deals as deal_service

router = APIRouter(prefix="/api/contacts")
joined = contacts.outerjoin(
    organizations, contacts.c.organization_id == organizations.c.id
)
projection = select(
    contacts, organizations.c.name.label("organization_name")
).select_from(joined)


def record(conn, id, *, lock=False):
    statement = projection.where(contacts.c.id == id)
    if lock:
        statement = statement.with_for_update(of=contacts)
    row = conn.execute(statement).mappings().one_or_none()
    if row is None:
        raise Problem(404, "not_found", "Contact not found")
    return dict(row)


def validate_organization(conn, body):
    id = body.get("organization_id")
    if id and not lock_reference(conn, organizations, id):
        raise Problem(
            422,
            "validation",
            "Check the highlighted fields",
            {"organization_id": "Organization does not exist"},
        )


@router.get("")
def listing(
    request: Request,
    q: str = "",
    status: Literal["lead", "qualified", "customer"] | None = None,
    sort: str = "name",
    direction: str = Query("asc", pattern="^(asc|desc)$"),
):
    columns = {
        key: contacts.c[key]
        for key in (
            "name",
            "email",
            "phone",
            "job_title",
            "status",
            "created_at",
            "updated_at",
        )
    }
    columns["organization_name"] = organizations.c.name
    if sort not in columns:
        raise Problem(
            422,
            "validation",
            "Choose a valid sort field",
            {"sort": "Invalid sort field"},
        )
    statement = projection
    query = q.strip().casefold()
    if status:
        statement = statement.where(contacts.c.status == status)
    column = func.lower(columns[sort])
    statement = statement.order_by(
        column.desc() if direction == "desc" else column.asc(), contacts.c.id.asc()
    )
    with request.app.state.engine.connect() as conn:
        items = [
            dict(row)
            for row in conn.execute(statement).mappings()
            if matches_text(row, query, ("name", "email", "organization_name"))
        ]
    return {"items": items, "total": len(items)}


@router.post("", status_code=201)
def create(body: Contact, request: Request):
    now = datetime.now(UTC).isoformat()
    item = {
        **body.model_dump(),
        **request.state.actor.attribution(new=True),
        "id": str(uuid4()),
        "created_at": now,
        "updated_at": now,
    }
    with request.app.state.engine.begin() as conn:
        validate_organization(conn, item)
        conn.execute(contacts.insert().values(**item))
        return {"item": record(conn, item["id"])}


@router.get("/{id}")
def detail(id: str, request: Request):
    with request.app.state.engine.connect() as conn:
        return {
            "item": {
                **record(conn, id),
                "deals": deal_service.related(conn, deals.c.main_contact_id, id),
            }
        }


@router.patch("/{id}")
def update(id: str, body: ContactPatch, request: Request):
    with request.app.state.engine.begin() as conn:
        record(conn, id)
        changes = body.model_dump(exclude_unset=True)
        validate_organization(conn, changes)
        conn.execute(
            contacts.update()
            .where(contacts.c.id == id)
            .values(
                **changes,
                **request.state.actor.attribution(),
                updated_at=datetime.now(UTC).isoformat(),
            )
        )
        return {"item": record(conn, id)}


@router.delete("/{id}", status_code=204)
def remove(id: str, request: Request):
    with request.app.state.engine.begin() as conn:
        record(conn, id, lock=True)
        blockers = [
            {"resource": "deals", **row}
            for row in deal_service.related(conn, deals.c.main_contact_id, id)
        ]
        blockers.extend(activities.contact_blockers(conn, id))
        if blockers:
            raise Problem(
                409,
                "dependencies",
                f"{len(blockers)} linked records block deletion. Reassign or delete them first.",
                dependencies=blockers,
            )
        conn.execute(delete(contacts).where(contacts.c.id == id))
    return Response(status_code=204)


@router.get("/{id}/timeline")
def timeline(id: str, request: Request):
    with request.app.state.engine.connect() as conn:
        record(conn, id)
        deals_for_contact = select(deals.c.id).where(deals.c.main_contact_id == id)
        return {
            "items": activities.timeline(
                conn, contact_id=id, deal_ids=deals_for_contact
            )
        }
