from sqlalchemy import create_engine, event, inspect, MetaData, Table, Column, String, Integer, Text, ForeignKey, select

metadata = MetaData()
settings = Table("app_metadata", metadata, Column("key", String, primary_key=True), Column("value", Integer, nullable=False))
organizations = Table("organizations", metadata,
    Column("id", String, primary_key=True), Column("name", String, nullable=False),
    Column("website", String), Column("industry", String), Column("notes", Text),
    Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False))
contacts = Table("contacts", metadata,
    Column("id", String, primary_key=True), Column("name", String, nullable=False),
    Column("status", String, nullable=False), Column("email", String), Column("phone", String),
    Column("job_title", String), Column("organization_id", ForeignKey("organizations.id")),
    Column("created_at", String, nullable=False), Column("updated_at", String, nullable=False))


def open_database(path):
    engine = create_engine(f"sqlite:///{path}", connect_args={"check_same_thread": False, "autocommit": False})

    @event.listens_for(engine, "connect")
    def configure(connection, _):
        # sqlite3's connection API enables foreign keys without handwritten SQL.
        import sqlite3
        connection.setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)

    with engine.begin() as conn:
        version = conn.execute(select(settings.c.value).where(settings.c.key == "schema_version")).scalar_one_or_none() if inspect(conn).has_table(settings.name) else None
        if version is not None and version not in (1, 2):
            raise RuntimeError("Unsupported database schema. Restore a compatible backup or use the matching application version; data was not reset.")
        metadata.create_all(conn)
        if version is None:
            conn.execute(settings.insert(), [{"key": "schema_version", "value": 2}, {"key": "revision", "value": 0}])
        elif version == 1:
            # Version 2 adds the contacts table; existing organization rows stay intact.
            conn.execute(settings.update().where(settings.c.key == "schema_version").values(value=2))
        initialized = conn.execute(select(settings.c.value).where(settings.c.key == "initialized")).scalar_one_or_none()
        if initialized is None:
            from backend.app.seed import seed
            seed(conn)
    return engine

