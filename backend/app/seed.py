from datetime import datetime, timezone
from uuid import uuid4
from filelock import FileLock, Timeout
from sqlalchemy import delete, select
from backend.app.config import database_path
from backend.app.database import organizations, contacts, settings, open_database


def seed(conn):
    now = datetime.now(timezone.utc).isoformat()
    conn.execute(organizations.insert(), [{"id": str(uuid4()), "name": name, "industry": industry, "created_at": now, "updated_at": now}
        for name, industry in [("Northstar Studio", "Design"), ("Cedar Works", "Manufacturing"), ("Harbor Analytics", "Technology"), ("Fieldstone Foods", "Food"), ("Lumen Health", "Healthcare"), ("Juniper Supply", "Wholesale"), ("Atlas Engineering", "Engineering"), ("Meadow Retail", "Retail"), ("Meridian Logistics", "Logistics"), ("Willow Learning", "Education"), ("Summit Energy", "Energy"), ("Orchard Media", "Media")]])
    org_ids = list(conn.execute(select(organizations.c.id).order_by(organizations.c.name)).scalars())
    names = ["Alex Morgan", "Sam Rivera", "Jordan Chen", "Taylor Brooks", "Casey Patel", "Jamie Ellis", "Robin Park", "Drew Bennett", "Cameron Reed", "Avery Lane"]
    conn.execute(contacts.insert(), [{"id": str(uuid4()), "name": name + (f" {index // 10 + 1}" if index >= 10 else ""), "status": ["lead", "qualified", "customer"][index % 3], "email": f"contact{index+1}@example.test", "phone": "+32 2 555 01 00", "job_title": "Operations director", "organization_id": None if index % 7 == 0 else org_ids[index % len(org_ids)], "created_at": now, "updated_at": now} for index, name in enumerate(names * 3)])
    conn.execute(settings.insert().values(key="initialized", value=1))


def reset():
    path = database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        with FileLock(str(path) + ".lock", timeout=0):
            engine = open_database(path)
            try:
                with engine.begin() as conn:
                    conn.execute(delete(contacts))
                    conn.execute(delete(organizations))
                    conn.execute(delete(settings).where(settings.c.key == "initialized"))
                    seed(conn)
                    conn.execute(settings.update().where(settings.c.key == "revision").values(value=settings.c.value + 1))
            finally:
                engine.dispose()
    except Timeout as exc:
        raise RuntimeError("Database is in use. Stop Accountable before resetting. If a process crashed, confirm it has stopped and retry; do not remove an active lock.") from exc


if __name__ == "__main__":
    reset()
    print("Fictional sample data restored.")
