from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect, select

from backend.app.config import ROOT
from backend.app.database import settings


def test_initial_revision_is_repeatable(tmp_path):
    engine = create_engine(f"sqlite:///{tmp_path / 'migration.sqlite3'}")
    config = Config(str(ROOT / "alembic.ini"))
    try:
        for _ in range(2):
            with engine.begin() as conn:
                config.attributes["connection"] = conn
                command.upgrade(config, "head")
                columns = inspect(conn).get_columns("deals")
                assert {column["name"] for column in columns} >= {
                    "created_by",
                    "updated_by",
                    "creator_label",
                }
                assert (
                    conn.scalar(
                        select(settings.c.value).where(settings.c.key == "revision")
                    )
                    == 0
                )
    finally:
        engine.dispose()
