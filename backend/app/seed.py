import os
from datetime import UTC, date, datetime, time, timedelta
from uuid import uuid4

from filelock import FileLock, Timeout
from sqlalchemy import delete, select, text

from backend.app import clock
from backend.app.config import database_path
from backend.app.contracts import Activity
from backend.app.database import (
    activities,
    contacts,
    deals,
    migrate_postgres,
    open_database,
    organizations,
    postgres_engine,
    settings,
)
from backend.app.services import activities as activity_service
from backend.app.services import deals as deal_service
from backend.app.services.dashboard import month_key


def seed(conn):
    now = clock.now()
    conn.execute(
        organizations.insert(),
        [
            {
                "id": str(uuid4()),
                "name": name,
                "industry": industry,
                "created_at": now,
                "updated_at": now,
            }
            for name, industry in [
                ("Northstar Studio", "Design"),
                ("Cedar Works", "Manufacturing"),
                ("Harbor Analytics", "Technology"),
                ("Fieldstone Foods", "Food"),
                ("Lumen Health", "Healthcare"),
                ("Juniper Supply", "Wholesale"),
                ("Atlas Engineering", "Engineering"),
                ("Meadow Retail", "Retail"),
                ("Meridian Logistics", "Logistics"),
                ("Willow Learning", "Education"),
                ("Summit Energy", "Energy"),
                ("Orchard Media", "Media"),
            ]
        ],
    )
    org_ids = list(
        conn.execute(
            select(organizations.c.id).order_by(organizations.c.name)
        ).scalars()
    )
    names = [
        "Alex Morgan",
        "Sam Rivera",
        "Jordan Chen",
        "Taylor Brooks",
        "Casey Patel",
        "Jamie Ellis",
        "Robin Park",
        "Drew Bennett",
        "Cameron Reed",
        "Avery Lane",
    ]
    conn.execute(
        contacts.insert(),
        [
            {
                "id": str(uuid4()),
                "name": name + (f" {index // 10 + 1}" if index >= 10 else ""),
                "status": ["lead", "qualified", "customer"][index % 3],
                "email": f"contact{index + 1}@example.test",
                "phone": "+32 2 555 01 00",
                "job_title": "Operations director",
                "organization_id": None
                if index % 7 == 0
                else org_ids[index % len(org_ids)],
                "created_at": now,
                "updated_at": now,
            }
            for index, name in enumerate(names * 3)
        ],
    )
    people = list(
        conn.execute(select(contacts.c.id).order_by(contacts.c.name)).scalars()
    )
    today = clock.today()
    names = (
        "Process review",
        "Supply agreement",
        "Reporting rollout",
        "Operations pilot",
        "Annual renewal",
        "Training proposal",
    )
    subjects = ("Rollout", "Renewal", "License", "Expansion", "Workshop", "Pilot")
    sample_deals = []
    for index in range(36):
        cycle, stage_index = divmod(index, len(deal_service.DEFAULTS))
        stage = tuple(deal_service.DEFAULTS)[stage_index]
        name = (
            names[index]
            if cycle == 0
            else f"Regional {subjects[stage_index].lower()} {cycle}"
        )
        values = {
            "name": name,
            "stage": "new" if cycle else stage,
            "organization_id": org_ids[index % len(org_ids)],
            "main_contact_id": people[index % len(people)],
            "value_cents": (index + 2) * 125_000,
            "expected_close_date": (
                today + timedelta(days=stage_index * 4 + cycle - 2)
            ).isoformat(),
        }
        deal = deal_service.save(conn, values)
        if cycle and stage != "new":
            day = (
                date.fromisoformat(month_key(today, -cycle) + "-01")
                if stage in deal_service.CLOSED
                else today - timedelta(days=cycle)
            )
            changed = {"stage": stage}
            if stage in deal_service.CLOSED:
                changed["actual_close_date"] = day.isoformat()
            deal = deal_service.save(
                conn,
                changed,
                deal,
                timestamp=datetime.combine(day, time(10), UTC).isoformat(),
            )
        sample_deals.append(deal["id"])

    descriptions = (
        "Review project scope",
        "Confirm next steps",
        "Send revised proposal",
        "Share implementation dates",
        "Check contract approval",
        "Schedule product walkthrough",
        "Request purchase order",
    )
    for index in range(70):
        parent = (
            {"contact_id": people[index % len(people)]}
            if index % 4 == 0
            else {"deal_id": sample_deals[index % len(sample_deals)]}
        )
        kind = ("note", "call", "email")[index % 3]
        due = (
            (today + timedelta(days=index % 13 - 6)).isoformat()
            if index % 3 != 0
            else None
        )
        timestamp = datetime.combine(
            today - timedelta(days=index // 4), time(9, index % 60), UTC
        )
        record = activity_service.save(
            conn,
            Activity(
                **parent,
                type=kind,
                description=descriptions[index % len(descriptions)],
                follow_up_date=due,
                occurred_at=timestamp.isoformat(),
            ),
        )
        if due and index % 5 == 0:
            conn.execute(
                activities.update()
                .where(activities.c.id == record["id"])
                .values(completed_at=now)
            )
    conn.execute(settings.insert().values(key="initialized", value=1))


def replace_sample_data(conn):
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))
    conn.execute(delete(settings).where(settings.c.key == "initialized"))
    seed(conn)
    conn.execute(
        settings.update()
        .where(settings.c.key == "revision")
        .values(value=settings.c.value + 1)
    )


def reset_postgres():
    url = os.environ.get("ACCOUNTABLE_RESET_DATABASE_URL", "")
    if not url.startswith(("postgresql://", "postgres://", "postgresql+psycopg://")):
        raise RuntimeError(
            "Explicitly set ACCOUNTABLE_RESET_DATABASE_URL to the development Postgres database"
        )
    engine = postgres_engine(url)
    try:
        with engine.begin() as conn:
            if not conn.scalar(text("SELECT pg_try_advisory_xact_lock(19430502)")):
                raise RuntimeError(
                    "Database is in use. Stop Accountable before resetting."
                )
            migrate_postgres(conn)
            replace_sample_data(conn)
    finally:
        engine.dispose()


def reset():
    if os.environ.get("ACCOUNTABLE_TEST") != "1":
        reset_postgres()
        return
    path = database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    try:
        with FileLock(str(path) + ".lock", timeout=0):
            engine = open_database(path)
            try:
                with engine.begin() as conn:
                    replace_sample_data(conn)
            finally:
                engine.dispose()
    except Timeout as exc:
        raise RuntimeError(
            "Database is in use. Stop Accountable before resetting. If a process crashed, confirm it has stopped and retry; do not remove an active lock."
        ) from exc


if __name__ == "__main__":
    reset()
    print("Fictional sample data restored.")
