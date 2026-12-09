from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo

import pytest

from backend import clock
from backend.clock import now, today  # the real ones: conftest patches the module's names

BEFORE_MIDNIGHT_UTC = datetime(2026, 6, 15, 23, 30, 45, 123456, tzinfo=UTC)


@pytest.fixture
def instant(monkeypatch):
    monkeypatch.setattr(clock, "_utcnow", lambda: BEFORE_MIDNIGHT_UTC)
    monkeypatch.setenv("ACCOUNTABLE_TIMEZONE", "Asia/Kuala_Lumpur")


def test_today_is_the_team_date_not_utc(instant):
    assert today() == date(2026, 6, 16)


def test_now_is_the_team_time_to_the_second(instant):
    assert now() == datetime(2026, 6, 16, 7, 30, 45)


def test_another_zone_gives_another_date(instant, monkeypatch):
    monkeypatch.setenv("ACCOUNTABLE_TIMEZONE", "America/Los_Angeles")
    assert (today(), now().hour) == (date(2026, 6, 15), 16)


def test_without_a_setting_the_computers_zone_is_used(instant, monkeypatch):
    monkeypatch.delenv("ACCOUNTABLE_TIMEZONE")
    monkeypatch.setattr(clock, "_system_zone", lambda: "Pacific/Auckland")
    assert (clock.zone_name(), today(), now().hour) == ("Pacific/Auckland", date(2026, 6, 16), 11)


def test_the_computers_zone_is_a_real_zone_name():
    assert ZoneInfo(clock._system_zone())
