from sqlalchemy import (
    Column,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    event,
    inspect,
    select,
)

metadata = MetaData()
settings = Table(
    "app_metadata",
    metadata,
    Column("key", String, primary_key=True),
    Column("value", Integer, nullable=False),
)
organizations = Table(
    "organizations",
    metadata,
    Column("id", String, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
)
contacts = Table(
    "contacts",
    metadata,
    Column("id", String, primary_key=True),
    Column("name", String, nullable=False),
    Column("status", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", ForeignKey("organizations.id")),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
)


deals = Table(
    "deals",
    metadata,
    Column("id", String, primary_key=True),
    Column("name", String, nullable=False),
    Column(
        "organization_id", ForeignKey("organizations.id"), nullable=False, index=True
    ),
    Column("main_contact_id", ForeignKey("contacts.id"), nullable=False, index=True),
    Column("value_cents", Integer, nullable=False),
    Column("stage", String, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("expected_close_date", String, nullable=False),
    Column("actual_close_date", String),
    Column("position", Integer, nullable=False),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
    Index("ix_deals_stage_position", "stage", "position"),
)
stage_events = Table(
    "stage_events",
    metadata,
    Column("id", String, primary_key=True),
    Column(
        "deal_id",
        ForeignKey("deals.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    ),
    Column("from_stage", String, nullable=False),
    Column("to_stage", String, nullable=False),
    Column("occurred_at", String, nullable=False),
)


activities = Table(
    "activities",
    metadata,
    Column("id", String, primary_key=True),
    Column("contact_id", ForeignKey("contacts.id"), index=True),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE"), index=True),
    Column("type", String, nullable=False),
    Column("description", Text, nullable=False),
    Column("occurred_at", String, nullable=False),
    Column("follow_up_date", String),
    Column("completed_at", String),
    Column("created_at", String, nullable=False),
    Column("updated_at", String, nullable=False),
)


def open_database(path):
    engine = create_engine(
        f"sqlite:///{path}",
        connect_args={"check_same_thread": False, "autocommit": False},
    )

    @event.listens_for(engine, "connect")
    def configure(connection, _):
        # sqlite3's connection API enables foreign keys without handwritten SQL.
        import sqlite3

        connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)
        connection.create_function("casefold", 1, casefold, deterministic=True)

    with engine.begin() as conn:
        version = (
            conn.execute(
                select(settings.c.value).where(settings.c.key == "schema_version")
            ).scalar_one_or_none()
            if inspect(conn).has_table(settings.name)
            else None
        )
        if version is not None and version not in (1, 2, 3, 4):
            raise RuntimeError(
                "Unsupported database schema. Restore a compatible backup or use the matching application version; data was not reset."
            )
        metadata.create_all(conn)
        if version is None:
            conn.execute(
                settings.insert(),
                [
                    {"key": "schema_version", "value": 4},
                    {"key": "revision", "value": 0},
                ],
            )
        elif version < 4:
            # New tables are created above without replacing existing rows.
            conn.execute(
                settings.update()
                .where(settings.c.key == "schema_version")
                .values(value=4)
            )
        initialized = conn.execute(
            select(settings.c.value).where(settings.c.key == "initialized")
        ).scalar_one_or_none()
        if initialized is None:
            from backend.app.seed import seed

            seed(conn)
    return engine


def casefold(value: str | None) -> str | None:
    return value.casefold() if value is not None else None
