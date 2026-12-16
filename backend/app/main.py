from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from filelock import FileLock, Timeout

from backend.app.api.activities import router as activities_router
from backend.app.api.contacts import router as contacts_router
from backend.app.api.dashboard import router as dashboard_router
from backend.app.api.deals import router as deals_router
from backend.app.api.organizations import router
from backend.app.api.pipeline import router as pipeline_router
from backend.app.config import database_path
from backend.app.database import open_database
from backend.app.errors import Problem


@asynccontextmanager
async def lifespan(app):
    path = database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    lock = FileLock(str(path) + ".lock", timeout=0)
    try:
        lock.acquire()
    except Timeout as exc:
        raise RuntimeError(
            "Database is in use. Stop the owning app before restarting or resetting."
        ) from exc
    try:
        app.state.engine = open_database(path)
        yield
    finally:
        if hasattr(app.state, "engine"):
            app.state.engine.dispose()
        lock.release()


app = FastAPI(title="Accountable", lifespan=lifespan)
app.include_router(router)
app.include_router(contacts_router)
app.include_router(deals_router)
app.include_router(activities_router)
app.include_router(pipeline_router)
app.include_router(dashboard_router)


@app.exception_handler(Problem)
async def problem_handler(request, exc):
    return JSONResponse(exc.body, status_code=exc.status)


@app.exception_handler(RequestValidationError)
async def validation_handler(request, exc):
    fields = {str(error["loc"][-1]): error["msg"] for error in exc.errors()}
    return JSONResponse(
        Problem(422, "validation", "Check the highlighted fields", fields).body,
        status_code=422,
    )


@app.exception_handler(Exception)
async def unexpected_handler(request, exc):
    return JSONResponse(
        Problem(
            500,
            "unavailable",
            "The request could not be completed. Refresh to check the saved state before retrying.",
        ).body,
        status_code=500,
    )


@app.get("/api/health")
def health():
    return {"status": "ok"}
