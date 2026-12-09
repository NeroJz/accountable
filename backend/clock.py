"""Today's date and the current time in the team timezone, in one place so tests can fix them."""

import os
from datetime import UTC, date, datetime
from zoneinfo import ZoneInfo


def _utcnow() -> datetime:
    return datetime.now(UTC)


def _system_zone() -> str:
    """The computer's zone name from the /etc/localtime link, or UTC where there is none."""
    _, found, name = os.path.realpath("/etc/localtime").partition("zoneinfo/")
    return name if found else "UTC"


def zone_name() -> str:
    """The team timezone: ACCOUNTABLE_TIMEZONE, else the computer's own zone."""
    return os.environ.get("ACCOUNTABLE_TIMEZONE") or _system_zone()


def _team_time() -> datetime:
    return _utcnow().astimezone(ZoneInfo(zone_name())).replace(microsecond=0, tzinfo=None)


def now() -> datetime:
    """The team's time, to the second, without a zone."""
    return _team_time()


def today() -> date:
    """The team's date."""
    return _team_time().date()
