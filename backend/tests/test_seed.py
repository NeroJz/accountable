from collections import Counter

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select

from backend import db, seed
from backend.crm import stages
from backend.main import app
from backend.tests.conftest import TODAY, add_org


def counts():
    with db.engine.connect() as conn:
        tables = (db.organizations, db.contacts, db.deals, db.activities)
        return [conn.scalar(select(func.count()).select_from(t)) for t in tables]


def run_seed():
    with db.engine.begin() as conn:
        seed.seed(conn)


def test_startup_fills_a_new_database(tmp_path):
    db.use_database(f"sqlite:///{tmp_path / 'new.db'}")
    with TestClient(app):
        pass
    assert counts()[0] == 12


def test_startup_leaves_an_emptied_database_empty():
    with TestClient(app):
        pass
    assert counts() == [0, 0, 0, 0]


def test_startup_leaves_existing_data_alone():
    add_org("Mine")
    with TestClient(app):
        pass
    assert counts()[0] == 1


def test_seed_covers_the_spec(client):
    run_seed()
    orgs, contacts, deals, activities = counts()
    assert (orgs, 30 <= contacts <= 40, 40 <= deals <= 50, 100 <= activities <= 140) == (
        12,
        True,
        True,
        True,
    )

    deal_rows = client.get("/api/deals").json()
    assert {d["stage"] for d in deal_rows} == set(stages.STAGES)
    assert 4 <= sum(d["late"] for d in deal_rows) <= 5
    assert all(3000 <= d["value"] <= 120000 for d in deal_rows)
    for d in deal_rows:
        if stages.is_open(d["stage"]):
            assert stages.OPEN_STAGES.index(d["furthest_stage"]) >= stages.OPEN_STAGES.index(
                d["stage"]
            )

    contact_rows = client.get("/api/contacts").json()
    assert Counter(c["status"] for c in contact_rows) == {
        "lead": 12,
        "qualified": 12,
        "customer": 12,
    }
    assert any(c["organization_id"] is None for c in contact_rows)

    body = client.get("/api/dashboard").json()
    assert len(body["follow_ups"]["overdue"]) == 4
    assert len(body["follow_ups"]["upcoming"]) == 6
    assert all(m["won"] > 0 for m in body["months"])
    assert len(body["recent"]) == 10


def test_stage_changes_match_each_deal(client):
    run_seed()
    for deal in client.get("/api/deals").json():
        timeline = client.get(f"/api/deals/{deal['id']}").json()["timeline"]
        changes = [e for e in timeline if e["type"] == "stage_change"]
        if changes:
            assert changes[0]["to_stage"] == deal["stage"]
        if not stages.is_open(deal["stage"]):
            assert changes and changes[0]["occurred_at"][:10] == deal["close_date"]
            assert deal["close_date"] <= TODAY.isoformat()


def test_reseeding_gives_the_same_counts():
    run_seed()
    first = counts()
    add_org("Extra")
    run_seed()
    assert counts() == first


def test_every_sample_record_is_by_sample_data():
    run_seed()
    with db.engine.connect() as conn:
        for table in (db.organizations, db.contacts, db.deals, db.activities):
            rows = conn.execute(select(table.c.created_by, table.c.updated_by)).all()
            assert rows
            assert set(rows) == {("Sample data", "Sample data")}


def test_the_seed_command_refuses_a_database_that_is_not_sqlite(monkeypatch):
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pw@localhost:5432/postgres")
    db.use_database("postgresql://user:pw@localhost:5432/postgres")
    monkeypatch.setattr(db, "migrate", lambda: pytest.fail("touched the database"))
    with pytest.raises(SystemExit, match="SQLite"):
        seed.main()


def test_the_seed_command_fills_a_sqlite_database():
    seed.main()
    assert counts()[0] == 12
