"""Today's date and the current time from the local clock, in one place so tests can fix them."""

from datetime import date, datetime


def today() -> date:
    """Today's local date."""
    return date.today()


def now() -> datetime:
    """The local time, to the second."""
    return datetime.now().replace(microsecond=0)
