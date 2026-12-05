from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from fastapi.testclient import TestClient
from sqlalchemy import func, insert, inspect, select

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
        conn.execute(insert(db.organizations).values(name="Kept Ltd", created_at=clock.now()))
    with TestClient(app) as client:
        assert client.get("/api/health").status_code == 200
    with db.engine.connect() as conn:
        assert conn.scalar(select(func.count()).select_from(db.organizations)) == 1
