from types import SimpleNamespace
from typing import cast

from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from fastapi.testclient import TestClient
from sqlalchemy import Connection, func, insert, inspect, select, text

from backend import clock, db
from backend.main import app


def schema_diff():
    with db.engine.connect() as conn:
        return compare_metadata(MigrationContext.configure(conn), db.metadata)


def test_migrated_schema_matches_table_definitions():
    assert set(inspect(db.engine).get_table_names()) >= {
        "organizations",
        "contacts",
        "deals",
        "activities",
    }
    assert schema_diff() == []


def test_migrating_again_changes_nothing():
    db.migrate()
    assert schema_diff() == []


def test_existing_data_survives_restart():
    with db.engine.begin() as conn:
        conn.execute(
            insert(db.organizations).values(
                name="Kept Ltd", created_at=clock.now(), created_by="a@b.c", updated_by="a@b.c"
            )
        )
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200
    with db.engine.connect() as conn:
        assert conn.scalar(select(func.count()).select_from(db.organizations)) == 1


def upgrade_to(revision):
    config = Config(db.ROOT / "alembic.ini")
    with db.engine.begin() as conn:
        config.attributes["connection"] = conn
        command.upgrade(config, revision)


def test_rows_from_before_0002_are_credited_to_sample_data_and_keep_their_links(tmp_path):
    db.use_database(f"sqlite:///{tmp_path / 'old.db'}")
    upgrade_to("0001")
    now = clock.now().isoformat(sep=" ")
    with db.engine.begin() as conn:
        conn.execute(
            text("INSERT INTO organizations (id, name, created_at) VALUES (1, 'Old', :n)"),
            {"n": now},
        )
        conn.execute(
            text(
                "INSERT INTO contacts (id, name, organization_id, status, created_at)"
                " VALUES (1, 'Ann', 1, 'lead', :n)"
            ),
            {"n": now},
        )
        conn.execute(
            text(
                "INSERT INTO deals (id, name, organization_id, contact_id, stage, value, probability,"
                " position, furthest_stage, created_at) VALUES (1, 'D', 1, 1, 'new', 1, 1, 0, 'new', :n)"
            ),
            {"n": now},
        )
        conn.execute(
            text(
                "INSERT INTO activities (id, type, description, occurred_at, contact_id, deal_id, done,"
                " created_at) VALUES (1, 'note', 'x', :n, 1, 1, 0, :n)"
            ),
            {"n": now},
        )
    db.migrate()
    with db.engine.connect() as conn:
        for table in (db.organizations, db.contacts, db.deals, db.activities):
            record = conn.execute(select(table)).mappings().one()
            assert (record["created_by"], record["updated_by"]) == ("Sample data", "Sample data")
        assert conn.scalar(select(db.contacts.c.organization_id)) == 1
        assert conn.scalar(select(db.deals.c.contact_id)) == 1
        assert conn.scalar(select(db.activities.c.deal_id)) == 1
    assert schema_diff() == []


class FakeConnection:
    """Records the statements run on it, claiming to be Postgres or SQLite."""

    def __init__(self, dialect_name):
        self.dialect = SimpleNamespace(name=dialect_name)
        self.statements = []

    def execute(self, statement):
        self.statements.append(str(statement))


def test_row_level_security_is_turned_on_for_every_table_on_postgres(monkeypatch):
    tables = ["organizations", "alembic_version"]
    monkeypatch.setattr(
        db, "inspect", lambda _conn: SimpleNamespace(get_table_names=lambda: tables)
    )
    conn = FakeConnection("postgresql")
    db.enable_row_level_security(cast(Connection, conn))
    assert conn.statements == [
        'ALTER TABLE "organizations" ENABLE ROW LEVEL SECURITY',
        'ALTER TABLE "alembic_version" ENABLE ROW LEVEL SECURITY',
    ]


def test_row_level_security_is_left_alone_on_sqlite():
    conn = FakeConnection("sqlite")
    db.enable_row_level_security(cast(Connection, conn))
    assert conn.statements == []
