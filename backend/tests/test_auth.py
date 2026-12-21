from email.message import Message
from io import BytesIO
from urllib.error import HTTPError, URLError

import pytest
from fastapi.testclient import TestClient

from backend.app.auth import Actor, verify_supabase
from backend.app.errors import Problem
from backend.app.main import app
from backend.tests.fixture_app import TEST_HEADERS, fixture_app


@pytest.mark.parametrize("token", ["", "invalid", "expired"])
def test_all_api_routes_require_authentication(client, token):
    headers = {"Authorization": f"Bearer {token}" if token else ""}
    for path in (
        "health",
        "organizations",
        "contacts",
        "deals",
        "pipeline",
        "dashboard",
        "search",
    ):
        assert client.get(f"/api/{path}", headers=headers).status_code == 401
    assert client.post("/api/activities", headers=headers, json={}).status_code == 401
    assert client.get("/api/health", headers=TEST_HEADERS).json() == {"status": "ok"}


def test_fixture_ignores_real_settings_and_production_excludes_fixture(
    tmp_path, monkeypatch
):
    monkeypatch.setenv("DATABASE_URL", "postgresql://unused.invalid/postgres")
    monkeypatch.setenv("SUPABASE_URL", "https://unused.invalid")
    fixture = fixture_app(tmp_path / "isolated.sqlite3")
    with TestClient(fixture, headers=TEST_HEADERS) as client:
        assert fixture.state.engine.dialect.name == "sqlite"
        assert client.get("/auth/config").json()["url"] == "/auth/test"
        assert client.get("/api/health").status_code == 200
    assert not any(route.path.startswith("/auth/test/") for route in app.routes)


def test_supabase_adapter_uses_verified_identity(monkeypatch):
    def lookup(request, timeout):
        assert request.full_url == "https://example.test/auth/v1/user"
        assert request.get_header("Authorization") == "Bearer fixture-token"
        assert request.get_header("Apikey") == "fixture-publishable"
        assert timeout == 5
        return BytesIO(
            b'{"id":"verified","email":"a@example.test","user_metadata":{"display_name":"Alex"}}'
        )

    monkeypatch.setattr("backend.app.auth.urlopen", lookup)
    assert verify_supabase(
        "https://example.test", "fixture-publishable", "fixture-token"
    ) == Actor("verified", "Alex")


def test_supabase_adapter_distinguishes_rejection_from_outage(monkeypatch):
    def fail_with(error):
        def fail(*args, **kwargs):
            raise error

        monkeypatch.setattr("backend.app.auth.urlopen", fail)

    fail_with(HTTPError("https://example.test", 401, "Rejected", Message(), BytesIO()))
    assert (
        verify_supabase("https://example.test", "fixture-publishable", "expired")
        is None
    )
    fail_with(URLError("Unavailable"))
    with pytest.raises(Problem) as failure:
        verify_supabase("https://example.test", "fixture-publishable", "fixture-token")
    assert failure.value.status == 503
