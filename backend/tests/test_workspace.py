import pytest
from fastapi.testclient import TestClient

from backend.app.config import DEMO_PATH, database_path
from backend.app.main import app


def test_health_and_lock_release(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(tmp_path / "test.sqlite3"))
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    for _ in range(2):
        with TestClient(app) as client:
            assert client.get("/api/health").json() == {"status": "ok"}


def test_refuse_demo_database(monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(DEMO_PATH))
    with pytest.raises(RuntimeError, match="disposable"):
        database_path()
