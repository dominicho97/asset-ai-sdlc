import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from backend.app.database import open_database, organizations, settings
from backend.app.main import app
from backend.app.seed import reset


def test_seed_once_empty_database_and_restart(tmp_path, monkeypatch):
    path = tmp_path / "persist.sqlite3"
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(path))
    with TestClient(app) as client:
        assert client.get("/api/organizations").json()["total"] == 12
        item = client.post("/api/organizations", json={"name": "Sentinel"}).json()[
            "item"
        ]
    with TestClient(app) as client:
        assert (
            client.get(f"/api/organizations/{item['id']}").json()["item"]["name"]
            == "Sentinel"
        )
        for deal in client.get("/api/deals").json()["items"]:
            assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
        for contact in client.get("/api/contacts").json()["items"]:
            parent = f"/api/contacts/{contact['id']}"
            for event in client.get(parent + "/timeline").json()["items"]:
                assert (
                    client.delete(f"/api/activities/{event['id']}").status_code == 204
                )
            assert client.delete(parent).status_code == 204
        for item in client.get("/api/organizations").json()["items"]:
            assert client.delete(f"/api/organizations/{item['id']}").status_code == 204
    with TestClient(app) as client:
        assert client.get("/api/organizations").json()["total"] == 0
        with pytest.raises(RuntimeError, match="in use"):
            reset()
    reset()
    with TestClient(app) as client:
        assert client.get("/api/organizations").json()["total"] == 12


def test_reset_failure_rolls_back(tmp_path, monkeypatch):
    path = tmp_path / "rollback.sqlite3"
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(path))
    engine = open_database(path)
    with engine.begin() as conn:
        original = list(conn.execute(select(organizations)).mappings())

    def fail(conn):
        conn.execute(delete(organizations))
        raise RuntimeError("Injected seed failure")

    monkeypatch.setattr("backend.app.seed.seed", fail)
    with pytest.raises(RuntimeError, match="Injected"):
        reset()
    with engine.connect() as conn:
        assert list(conn.execute(select(organizations)).mappings()) == original
        assert (
            conn.execute(
                select(settings.c.value).where(settings.c.key == "initialized")
            ).scalar_one()
            == 1
        )
    engine.dispose()
