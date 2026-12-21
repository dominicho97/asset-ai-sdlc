import os
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEMO_PATH = ROOT / "data" / "accountable.sqlite3"


@dataclass(frozen=True)
class AppSettings:
    database_url: str
    supabase_url: str
    publishable_key: str

    @classmethod
    def from_environment(cls):
        values = [
            os.environ.get(name, "").strip()
            for name in ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY")
        ]
        if not all(values):
            raise RuntimeError(
                "Set DATABASE_URL, SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY"
            )
        database_url, url, key = values
        if not database_url.startswith(
            ("postgresql://", "postgres://", "postgresql+psycopg://")
        ):
            raise RuntimeError("DATABASE_URL must point to Postgres")
        if not url.startswith("https://"):
            raise RuntimeError("SUPABASE_URL must use HTTPS")
        if not key.startswith("sb_publishable_"):
            raise RuntimeError(
                "SUPABASE_PUBLISHABLE_KEY must be a Supabase publishable key"
            )
        return cls(database_url, url.rstrip("/"), key)


def database_path():
    path = Path(os.environ.get("ACCOUNTABLE_DB_PATH", str(DEMO_PATH))).resolve()
    if os.environ.get("ACCOUNTABLE_TEST") == "1" and path == DEMO_PATH.resolve():
        raise RuntimeError(
            "Tests must use a disposable database, never the demo database"
        )
    return path
