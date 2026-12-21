from shutil import copyfile

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from backend.app.database import (
    activities,
    contacts,
    deals,
    open_database,
    organizations,
    settings,
)
from backend.app.seed import reset
from backend.tests.fixture_app import TEST_HEADERS, fixture_app


def test_seed_once_empty_database_and_restart(tmp_path, monkeypatch):
    path = tmp_path / "persist.sqlite3"
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(path))
    app = fixture_app(path)
    with TestClient(app, headers=TEST_HEADERS) as client:
        assert client.get("/api/organizations").json()["total"] == 12
        item = client.post("/api/organizations", json={"name": "Sentinel"}).json()[
            "item"
        ]
    with TestClient(app, headers=TEST_HEADERS) as client:
        assert (
            client.get(f"/api/organizations/{item['id']}").json()["item"]["name"]
            == "Sentinel"
        )
        with app.state.engine.begin() as conn:
            for table in (activities, deals, contacts, organizations):
                conn.execute(delete(table))
    with TestClient(app, headers=TEST_HEADERS) as client:
        assert client.get("/api/organizations").json()["total"] == 0


def test_reset_restores_sample_data_after_app_stops(
    tmp_path, monkeypatch, seed_template
):
    path = tmp_path / "reset.sqlite3"
    copyfile(seed_template, path)
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(path))
    app = fixture_app(path)
    with TestClient(app, headers=TEST_HEADERS) as client:
        response = client.post("/api/organizations", json={"name": "Reset sentinel"})
        assert response.status_code == 201
        with pytest.raises(RuntimeError, match="in use"):
            reset()
    reset()
    with TestClient(app, headers=TEST_HEADERS) as client:
        assert client.get("/api/organizations").json()["total"] == 12


def test_reset_failure_rolls_back(tmp_path, monkeypatch):
    path = tmp_path / "rollback.sqlite3"
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(path))
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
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
