from shutil import copyfile

import pytest
from fastapi.testclient import TestClient

from backend.app.config import DEMO_PATH, database_path
from backend.tests.fixture_app import TEST_HEADERS, fixture_app


def test_health_and_lock_release(tmp_path, monkeypatch, seed_template):
    path = tmp_path / "test.sqlite3"
    copyfile(seed_template, path)
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(path))
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    for _ in range(2):
        with TestClient(fixture_app(path), headers=TEST_HEADERS) as client:
            assert client.get("/api/health").json() == {"status": "ok"}


def test_refuse_demo_database(monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(DEMO_PATH))
    with pytest.raises(RuntimeError, match="disposable"):
        database_path()
