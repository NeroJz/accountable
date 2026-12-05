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
)

ROOT = Path(__file__).resolve().parent.parent

metadata = MetaData()

organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String, nullable=False),
    Column("website", String),
    Column("industry", String),
    Column("notes", Text),
    Column("created_at", DateTime, nullable=False),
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
)


def db_path() -> Path:
    """The database file: ACCOUNTABLE_DB, or data/accountable.db."""
    return Path(os.environ.get("ACCOUNTABLE_DB", ROOT / "data" / "accountable.db"))


def create_db_engine(path: Path) -> Engine:
    """An engine for the SQLite file at path, with its folder created and foreign keys on for each connection."""
    path.parent.mkdir(parents=True, exist_ok=True)
    new_engine = create_engine(f"sqlite:///{path}")

    @event.listens_for(new_engine, "connect")
    def _foreign_keys_on(dbapi_connection, _record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return new_engine


engine = create_db_engine(db_path())


def use_database(path: Path) -> None:
    """Point the app at another database file (used by tests)."""
    global engine
    engine.dispose()
    engine = create_db_engine(path)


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
