from fastapi import APIRouter, Query, Request

from backend.app.services.search import search

router = APIRouter(prefix="/api")


@router.get("/search")
def workspace_search(request: Request, q: str = Query("", max_length=256)):
    with request.app.state.engine.connect() as conn:
        return {"items": search(conn, q)}
