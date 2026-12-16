import os
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DEMO_PATH = ROOT / "data" / "accountable.sqlite3"


def database_path():
    path = Path(os.environ.get("ACCOUNTABLE_DB_PATH", str(DEMO_PATH))).resolve()
    if os.environ.get("ACCOUNTABLE_TEST") == "1" and path == DEMO_PATH.resolve():
        raise RuntimeError(
            "Tests must use a disposable database, never the demo database"
        )
    return path
