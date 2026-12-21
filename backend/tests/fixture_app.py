import os
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import Request
from fastapi.responses import JSONResponse, Response
from filelock import FileLock

from backend.app.auth import Actor
from backend.app.config import database_path
from backend.app.database import open_database
from backend.app.main import create_app

USERS = {
    "fixture-alex": ("alex@example.test", Actor("alex", "Alex Rivera")),
    "fixture-sam": ("sam@example.test", Actor("sam", "Sam Lee")),
}
TEST_HEADERS = {"Authorization": "Bearer fixture-alex"}


def fixture_app(path: Path):
    @asynccontextmanager
    async def lifespan(app):
        path.parent.mkdir(parents=True, exist_ok=True)
        with FileLock(str(path) + ".lock", timeout=0):
            app.state.engine = open_database(path)
            app.state.verify_token = lambda token: USERS.get(token, (None, None))[1]
            app.state.auth_config = {
                "url": "/auth/test",
                "publishableKey": "fixture-publishable",
            }
            try:
                yield
            finally:
                app.state.engine.dispose()

    app = create_app(lifespan)

    @app.post("/auth/test/auth/v1/token")
    async def sign_in(request: Request):
        body = await request.json()
        token = next(
            (
                key
                for key, (email, _) in USERS.items()
                if body.get("email") == email and body.get("password") == "fixture-only"
            ),
            None,
        )
        if token is None:
            return JSONResponse(
                {"message": "Invalid login credentials"}, status_code=400
            )
        email, actor = USERS[token]
        return {
            "access_token": token,
            "refresh_token": token,
            "expires_in": 3600,
            "token_type": "bearer",
            "user": {
                "id": actor.id,
                "email": email,
                "user_metadata": {"display_name": actor.label},
            },
        }

    @app.post("/auth/test/auth/v1/logout")
    def logout():
        return Response(status_code=204)

    return app


def launch():
    if os.environ.get("ACCOUNTABLE_TEST") != "1":
        raise RuntimeError("The fixture server requires explicit test mode")
    return fixture_app(database_path())
