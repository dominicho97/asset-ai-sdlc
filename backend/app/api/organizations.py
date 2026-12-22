from datetime import UTC, datetime
from uuid import uuid4

from fastapi import APIRouter, Query, Request, Response
from sqlalchemy import delete, func, select

from backend.app.contracts import Organization, OrganizationPatch
from backend.app.database import contacts, deals, matches_text, organizations
from backend.app.errors import Problem
from backend.app.services import deals as deal_service

router = APIRouter(prefix="/api/organizations")


def record(conn, id, *, lock=False):
    statement = select(organizations).where(organizations.c.id == id)
    if lock:
        statement = statement.with_for_update(of=organizations)
    row = conn.execute(statement).mappings().one_or_none()
    if row is None:
        raise Problem(404, "not_found", "Organization not found")
    return dict(row)


@router.get("")
def listing(
    request: Request,
    q: str = "",
    sort: str = "name",
    direction: str = Query("asc", pattern="^(asc|desc)$"),
):
    if sort not in ("name", "website", "industry", "created_at", "updated_at"):
        raise Problem(
            422,
            "validation",
            "Choose a valid sort field",
            {"sort": "Invalid sort field"},
        )
    statement = select(organizations)
    query = q.strip().casefold()
    column = func.lower(organizations.c[sort])
    statement = statement.order_by(
        column.desc() if direction == "desc" else column.asc(), organizations.c.id.asc()
    )
    with request.app.state.engine.connect() as conn:
        items = [
            dict(row)
            for row in conn.execute(statement).mappings()
            if matches_text(row, query, ("name", "website", "industry"))
        ]
    return {"items": items, "total": len(items)}


@router.post("", status_code=201)
def create(body: Organization, request: Request):
    now = datetime.now(UTC).isoformat()
    item = {
        **body.model_dump(),
        **request.state.actor.attribution(new=True),
        "id": str(uuid4()),
        "created_at": now,
        "updated_at": now,
    }
    with request.app.state.engine.begin() as conn:
        conn.execute(organizations.insert().values(**item))
    return {"item": item}


@router.get("/{id}")
def detail(id: str, request: Request):
    with request.app.state.engine.connect() as conn:
        item = record(conn, id)
        related = [
            dict(row)
            for row in conn.execute(
                select(contacts.c.id, contacts.c.name)
                .where(contacts.c.organization_id == id)
                .order_by(contacts.c.name, contacts.c.id)
            ).mappings()
        ]
        return {
            "item": {
                **item,
                "contacts": related,
                "deals": deal_service.related(conn, deals.c.organization_id, id),
            }
        }


@router.patch("/{id}")
def update(id: str, body: OrganizationPatch, request: Request):
    with request.app.state.engine.begin() as conn:
        record(conn, id)
        conn.execute(
            organizations.update()
            .where(organizations.c.id == id)
            .values(
                **body.model_dump(exclude_unset=True),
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
            {"resource": "contacts", **dict(row)}
            for row in conn.execute(
                select(contacts.c.id, contacts.c.name).where(
                    contacts.c.organization_id == id
                )
            ).mappings()
        ]
        blockers.extend(
            {"resource": "deals", **row}
            for row in deal_service.related(conn, deals.c.organization_id, id)
        )
        if blockers:
            raise Problem(
                409,
                "dependencies",
                f"{len(blockers)} linked records block deletion. Reassign or delete them first.",
                dependencies=blockers,
            )
        conn.execute(delete(organizations).where(organizations.c.id == id))
    return Response(status_code=204)
