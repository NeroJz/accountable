"""Database engine, table definitions and migrations. The only SQLite-specific code."""

import os
from pathlib import Path
from typing import Annotated

from alembic import command
from alembic.config import Config
from alembic.migration import MigrationContext
from fastapi import Depends
from sqlalchemy import (
    Boolean,
    Column,
    Connection,
    Date,
    DateTime,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    event,
    inspect,
    text,
)
from sqlalchemy.engine import make_url

ROOT = Path(__file__).resolve().parent.parent

metadata = MetaData()


def _who() -> list[Column]:
    """created_by and updated_by: an email address, or "Sample data"."""
    return [
        Column("created_by", String, nullable=False),
        Column("updated_by", String, nullable=False),
    ]


organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    Column("created_at", DateTime, nullable=False),
    *_who(),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("email", String),
    Column("phone", String),
    Column("job_title", String),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL")),
    Column("status", String, nullable=False),
    Column("created_at", DateTime, nullable=False),
    *_who(),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("organization_id", Integer, ForeignKey("organizations.id", ondelete="SET NULL")),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL")),
    Column("stage", String, nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date),
    Column("position", Integer, nullable=False),
    Column("furthest_stage", String, nullable=False),
    Column("created_at", DateTime, nullable=False),
    *_who(),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String, nullable=False),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("contact_id", Integer, ForeignKey("contacts.id", ondelete="SET NULL")),
    Column("deal_id", Integer, ForeignKey("deals.id", ondelete="SET NULL")),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False),
    Column("created_at", DateTime, nullable=False),
    *_who(),
)


def create_db_engine(url: str) -> Engine:
    """An engine for a SQLite or Postgres URL. SQLite gets its folder created and foreign keys on."""
    parsed = make_url(url)
    if parsed.drivername == "postgresql":
        parsed = parsed.set(drivername="postgresql+psycopg")
    new_engine = create_engine(parsed)
    if parsed.get_backend_name() == "sqlite":
        if parsed.database:
            Path(parsed.database).parent.mkdir(parents=True, exist_ok=True)

        @event.listens_for(new_engine, "connect")
        def _foreign_keys_on(dbapi_connection, _record):
            cursor = dbapi_connection.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return new_engine


# Until startup checks the settings (H5) this may be an unused in-memory placeholder.
engine = create_db_engine(os.environ.get("DATABASE_URL") or "sqlite://")


def use_database(url: str) -> None:
    """Point the app at another database (used by tests)."""
    global engine
    engine.dispose()
    engine = create_db_engine(url)


POSITION_LOCK = 7_001


def lock_positions(conn: Connection) -> None:
    """Make changes to deal positions take turns (P9): a Postgres advisory lock until the transaction ends.

    SQLite has one writer at a time already, so it needs nothing.
    """
    if conn.dialect.name == "postgresql":
        conn.execute(text("SELECT pg_advisory_xact_lock(:key)"), {"key": POSITION_LOCK})


def migrate() -> bool:
    """Apply any pending Alembic migrations to the current database. Returns whether it was new."""
    config = Config(ROOT / "alembic.ini")
    with engine.begin() as connection:
        new = MigrationContext.configure(connection).get_current_revision() is None
        config.attributes["connection"] = connection
        command.upgrade(config, "head")
    return new


def connection():
    """FastAPI dependency: a connection inside a transaction, committed at the end."""
    with engine.begin() as conn:
        yield conn


Conn = Annotated[Connection, Depends(connection)]


def enable_row_level_security(conn: Connection) -> None:
    """On Postgres, turn row level security on for every table, with no policies.

    Supabase's own web API then reads and changes nothing. The backend connects as the tables'
    owner, which row level security does not limit.
    """
    if conn.dialect.name != "postgresql":
        return
    for name in inspect(conn).get_table_names():
        conn.execute(text(f'ALTER TABLE "{name}" ENABLE ROW LEVEL SECURITY'))
