from contextlib import asynccontextmanager
from functools import partial

from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import text

from backend.app.api.activities import router as activities_router
from backend.app.api.contacts import router as contacts_router
from backend.app.api.dashboard import router as dashboard_router
from backend.app.api.deals import router as deals_router
from backend.app.api.organizations import router as organizations_router
from backend.app.api.pipeline import router as pipeline_router
from backend.app.api.search import router as search_router
from backend.app.auth import authenticate, verify_supabase
from backend.app.config import ROOT, AppSettings
from backend.app.database import migrate_postgres, postgres_engine
from backend.app.errors import Problem


@asynccontextmanager
async def production_lifespan(app):
    settings = AppSettings.from_environment()
    engine = postgres_engine(settings.database_url)
    try:
        # Keep a shared lock while serving, so a development reset cannot race an app.
        with engine.connect().execution_options(isolation_level="AUTOCOMMIT") as conn:
            conn.execute(text("SELECT pg_advisory_lock_shared(19430502)"))
            with engine.begin() as migration:
                migrate_postgres(migration)
            app.state.engine = engine
            app.state.auth_config = {
                "url": settings.supabase_url,
                "publishableKey": settings.publishable_key,
            }
            app.state.verify_token = partial(
                verify_supabase, settings.supabase_url, settings.publishable_key
            )
            yield
    finally:
        engine.dispose()


def create_app(lifespan=production_lifespan):
    app = FastAPI(
        title="Accountable",
        lifespan=lifespan,
        docs_url=None,
        redoc_url=None,
        openapi_url=None,
    )
    api = APIRouter(dependencies=[Depends(authenticate)])
    for router in (
        organizations_router,
        contacts_router,
        deals_router,
        activities_router,
        pipeline_router,
        dashboard_router,
        search_router,
    ):
        api.include_router(router)
    api.add_api_route("/api/health", health)
    app.include_router(api)
    app.add_api_route("/auth/config", auth_config)
    app.add_exception_handler(Problem, problem_handler)
    app.add_exception_handler(RequestValidationError, validation_handler)
    app.add_exception_handler(Exception, unexpected_handler)
    return app


def health():
    return {"status": "ok"}


def auth_config(request: Request):
    return JSONResponse(
        request.app.state.auth_config, headers={"Cache-Control": "no-store"}
    )


async def problem_handler(request, exc):
    return JSONResponse(exc.body, status_code=exc.status)


async def validation_handler(request, exc):
    fields = {str(error["loc"][-1]): error["msg"] for error in exc.errors()}
    return JSONResponse(
        Problem(422, "validation", "Check the highlighted fields", fields).body,
        status_code=422,
    )


async def unexpected_handler(request, exc):
    return JSONResponse(
        Problem(
            500,
            "unavailable",
            "The request could not be completed. Refresh to check the saved state before retrying.",
        ).body,
        status_code=500,
    )


app = create_app()
DIST = ROOT / "frontend" / "dist"


@app.get("/{path:path}")
def serve_frontend(path: str):
    asset = (DIST / path).resolve()
    if not asset.is_relative_to(DIST) or path.split("/")[0] in ("api", "auth"):
        raise Problem(404, "not_found", "Page not found")
    if asset.is_file():
        return FileResponse(asset)
    index = DIST / "index.html"
    if index.is_file() and not path.startswith("assets/"):
        return FileResponse(index)
    raise Problem(404, "not_found", "Page not found")
