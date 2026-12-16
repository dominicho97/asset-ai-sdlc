from fastapi import APIRouter, Query, Request, Response
from sqlalchemy import String, func, or_

from backend.app.contracts import Deal, DealPatch
from backend.app.database import contacts, deals, organizations
from backend.app.errors import Problem
from backend.app.services import activities
from backend.app.services import deals as service

router = APIRouter(prefix="/api/deals")


@router.get("")
def listing(
    request: Request,
    q: str = "",
    sort: str = "name",
    direction: str = Query("asc", pattern="^(asc|desc)$"),
):
    columns = {
        key: deals.c[key]
        for key in (
            "name",
            "stage",
            "value_cents",
            "probability",
            "expected_close_date",
            "actual_close_date",
        )
    }
    columns.update(
        organization_name=organizations.c.name, main_contact_name=contacts.c.name
    )
    if sort not in columns:
        raise Problem(
            422,
            "validation",
            "Choose a valid sort field",
            {"sort": "Invalid sort field"},
        )
    statement = service.projection
    if q.strip():
        statement = statement.where(
            or_(
                *(
                    func.casefold(column).contains(
                        q.strip().casefold(), autoescape=True
                    )
                    for column in (deals.c.name, organizations.c.name, contacts.c.name)
                )
            )
        )
    column = columns[sort]
    if isinstance(column.type, String):
        column = func.lower(column)
    statement = statement.order_by(
        column.desc() if direction == "desc" else column.asc(), deals.c.id
    )
    with request.app.state.engine.connect() as conn:
        items = [service.summarize(row) for row in conn.execute(statement).mappings()]
    return {"items": items, "total": len(items)}


@router.post("", status_code=201)
def create(body: Deal, request: Request):
    with request.app.state.engine.begin() as conn:
        service.increment_revision(conn)
        return {
            "item": service.save(conn, body.model_dump(mode="json", exclude_unset=True))
        }


@router.get("/{id}")
def detail(id: str, request: Request):
    with request.app.state.engine.connect() as conn:
        return {"item": service.get(conn, id)}


@router.patch("/{id}")
def update(id: str, body: DealPatch, request: Request):
    with request.app.state.engine.begin() as conn:
        service.increment_revision(conn)
        return {
            "item": service.save(
                conn,
                body.model_dump(mode="json", exclude_unset=True),
                service.get(conn, id),
            )
        }


@router.delete("/{id}", status_code=204)
def remove(id: str, request: Request):
    with request.app.state.engine.begin() as conn:
        service.increment_revision(conn)
        item = service.get(conn, id)
        conn.execute(deals.delete().where(deals.c.id == id))
        service.set_order(conn, service.ordered_ids(conn, item["stage"]))
    return Response(status_code=204)


@router.get("/{id}/timeline")
def timeline(id: str, request: Request):
    with request.app.state.engine.connect() as conn:
        service.get(conn, id)
        return {"items": activities.timeline(conn, deal_ids=[id])}
