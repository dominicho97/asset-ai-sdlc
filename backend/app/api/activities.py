from fastapi import APIRouter, Request, Response

from backend.app.contracts import Activity, ActivityPatch
from backend.app.database import activities
from backend.app.services import activities as service

router = APIRouter(prefix="/api/activities")


@router.post("", status_code=201)
def create(body: Activity, request: Request):
    with request.app.state.engine.begin() as conn:
        return {"item": service.save(conn, body, actor=request.state.actor)}


@router.patch("/{id}")
def update(id: str, body: ActivityPatch, request: Request):
    with request.app.state.engine.begin() as conn:
        return {
            "item": service.save(
                conn, body, service.get(conn, id, lock=True), actor=request.state.actor
            )
        }


@router.delete("/{id}", status_code=204)
def remove(id: str, request: Request):
    with request.app.state.engine.begin() as conn:
        service.get(conn, id)
        conn.execute(activities.delete().where(activities.c.id == id))
    return Response(status_code=204)
