from fastapi import APIRouter, Query, Request

from backend.app.services.dashboard import dashboard

router = APIRouter(prefix="/api")


@router.get("/dashboard")
def view(request: Request, recent_limit: int = Query(10, ge=1)):
    with request.app.state.engine.connect() as conn:
        return dashboard(conn, recent_limit)
