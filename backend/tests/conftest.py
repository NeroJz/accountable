import time
from datetime import date, datetime

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from backend import auth, clock, db
from backend.main import app

TODAY = date(2026, 6, 15)
NOW = datetime(2026, 6, 15, 10, 30)
SUPABASE_URL = "https://test.supabase.example"


ISSUER = f"{SUPABASE_URL}/auth/v1"
USER = "tester@example.com"


@pytest.fixture(scope="session")
def signing_key():
    """An EC P-256 key made once per test session, standing in for Supabase's."""
    return ec.generate_private_key(ec.SECP256R1())


def make_token(key, email=USER, **overrides) -> str:
    """An access token signed with key, valid unless overrides say otherwise."""
    claims = {
        "iss": ISSUER,
        "aud": "authenticated",
        "exp": int(time.time()) + 3600,
        "sub": "user-1",
        "email": email,
    } | overrides
    return jwt.encode({k: v for k, v in claims.items() if v is not None}, key, "ES256")


@pytest.fixture(autouse=True)
def database(tmp_path, monkeypatch, signing_key):
    """A fresh SQLite database for each test, built by the migrations, with today fixed."""
    url = f"sqlite:///{tmp_path / 'test.db'}"
    monkeypatch.setenv("DATABASE_URL", url)
    monkeypatch.setenv("SUPABASE_URL", SUPABASE_URL)
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-key")
    db.use_database(url)
    db.migrate()
    monkeypatch.setattr(clock, "today", lambda: TODAY)
    monkeypatch.setattr(clock, "now", lambda: NOW)
    monkeypatch.setattr(auth, "signing_key", lambda _token, _url: signing_key.public_key())
    yield
    db.engine.dispose()


@pytest.fixture
def sign_in(signing_key):
    """A function making a client signed in as an email, that does not run the app's startup."""

    def make(email=USER) -> TestClient:
        test_client = TestClient(app)
        test_client.headers["Authorization"] = f"Bearer {make_token(signing_key, email)}"
        return test_client

    return make


@pytest.fixture
def client(sign_in):
    """A client signed in as tester@example.com."""
    return sign_in()


def add(table, **values) -> int:
    """Insert one row straight into the database and return its id."""
    from sqlalchemy import insert

    values = {"created_by": "Sample data", "updated_by": "Sample data"} | values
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
