from datetime import date, datetime

import pytest
from fastapi.testclient import TestClient

from backend import clock, db
from backend.main import app

TODAY = date(2026, 6, 15)
NOW = datetime(2026, 6, 15, 10, 30)


@pytest.fixture(autouse=True)
def database(tmp_path, monkeypatch):
    """A fresh database for each test, built by the migrations, with today fixed."""
    db.use_database(tmp_path / "test.db")
    db.migrate()
    monkeypatch.setattr(clock, "today", lambda: TODAY)
    monkeypatch.setattr(clock, "now", lambda: NOW)
    yield
    db.engine.dispose()


@pytest.fixture
def client():
    """A client that does not run the app's startup, so the database stays empty."""
    return TestClient(app)


def add(table, **values) -> int:
    """Insert one row straight into the database and return its id."""
    from sqlalchemy import insert

    with db.engine.begin() as conn:
        return conn.execute(insert(table).values(**values).returning(table.c.id)).scalar_one()


def add_org(name="Acme", **values) -> int:
    return add(db.organizations, name=name, created_at=NOW, **values)


def add_contact(name="Ann Lee", **values) -> int:
    values.setdefault("status", "lead")
    return add(db.contacts, name=name, created_at=NOW, **values)


def add_deal(name="Big deal", **values) -> int:
    values = {
        "stage": "new",
        "value": 1000,
        "probability": 10,
        "position": 0,
        "furthest_stage": "new",
    } | values
    return add(db.deals, name=name, created_at=NOW, **values)


def add_activity(description="Called", **values) -> int:
    values = {"type": "call", "occurred_at": NOW, "done": False} | values
    return add(db.activities, description=description, created_at=NOW, **values)


def row(table, record_id):
    from sqlalchemy import select

    with db.engine.connect() as conn:
        return conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
