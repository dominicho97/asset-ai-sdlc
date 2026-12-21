from shutil import copyfile

import pytest
from fastapi.testclient import TestClient

from backend.app.database import open_database
from backend.tests.fixture_app import TEST_HEADERS, fixture_app


@pytest.fixture(scope="session")
def seed_template(tmp_path_factory):
    path = tmp_path_factory.mktemp("template") / "seed.sqlite3"
    with pytest.MonkeyPatch.context() as settings:
        settings.setenv("ACCOUNTABLE_TEST", "1")
        settings.setenv("ACCOUNTABLE_TEST_TODAY", "2026-12-10")
        open_database(path).dispose()
    return path


@pytest.fixture
def client(tmp_path, monkeypatch, seed_template):
    monkeypatch.setenv("ACCOUNTABLE_TEST", "1")
    monkeypatch.setenv("ACCOUNTABLE_TEST_TODAY", "2026-12-10")
    path = tmp_path / "test.sqlite3"
    monkeypatch.setenv("ACCOUNTABLE_DB_PATH", str(path))
    copyfile(seed_template, path)
    with TestClient(fixture_app(path), headers=TEST_HEADERS) as client:
        yield client
