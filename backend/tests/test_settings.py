import pytest
from fastapi.testclient import TestClient

from backend import db, settings
from backend.main import app


@pytest.mark.parametrize("name", settings.REQUIRED)
def test_each_missing_setting_is_named(monkeypatch, name):
    monkeypatch.delenv(name)
    with pytest.raises(settings.MissingSettings, match=name):
        settings.load()


def test_all_missing_settings_are_named_together(monkeypatch):
    for name in settings.REQUIRED:
        monkeypatch.delenv(name)
    with pytest.raises(settings.MissingSettings) as error:
        settings.load()
    assert all(name in str(error.value) for name in settings.REQUIRED)


def test_the_app_refuses_to_start_without_a_setting(monkeypatch):
    monkeypatch.delenv("SUPABASE_URL")
    with pytest.raises(settings.MissingSettings, match="SUPABASE_URL"), TestClient(app):
        pass


def test_the_timezone_is_optional(monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_TIMEZONE", raising=False)
    assert settings.load().timezone is None
    monkeypatch.setenv("ACCOUNTABLE_TIMEZONE", "Asia/Kuala_Lumpur")
    assert settings.load().timezone == "Asia/Kuala_Lumpur"


def test_trailing_slash_on_the_supabase_url_is_dropped(monkeypatch):
    monkeypatch.setenv("SUPABASE_URL", "https://x.supabase.co/")
    assert settings.load().supabase_url == "https://x.supabase.co"


@pytest.mark.parametrize(
    ("url", "backend", "driver"),
    [
        ("sqlite:///some/dir/app.db", "sqlite", "pysqlite"),
        ("postgresql://user:pw@host:5432/postgres", "postgresql", "psycopg"),
        ("postgresql+psycopg://user:pw@host/postgres", "postgresql", "psycopg"),
    ],
)
def test_database_url_forms(url, backend, driver):
    engine = db.create_db_engine(url)
    assert (engine.dialect.name, engine.dialect.driver) == (backend, driver)
