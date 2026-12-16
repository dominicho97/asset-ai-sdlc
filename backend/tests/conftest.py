import pytest
from fastapi.testclient import TestClient

from backend.app.main import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.setenv("ACCOUNTABLE_TEST_TODAY", "2026-12-10")
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(tmp_path / "test.sqlite3"))
    with TestClient(app) as client:
        yield client
