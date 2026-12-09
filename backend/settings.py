"""Settings from the environment. The app never reads .env itself: `uv run --env-file` does."""

import os
from dataclasses import dataclass

REQUIRED = ("DATABASE_URL", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY")


class MissingSettings(RuntimeError):
    """Raised at startup when a required setting is not set."""


@dataclass(frozen=True)
class Settings:
    database_url: str
    supabase_url: str
    supabase_publishable_key: str
    timezone: str | None


def load() -> Settings:
    """The settings, or MissingSettings naming every required one that is missing."""
    missing = [name for name in REQUIRED if not os.environ.get(name)]
    if missing:
        raise MissingSettings(f"Missing required settings: {', '.join(missing)}. See .env.example.")
    return Settings(
        database_url=os.environ["DATABASE_URL"],
        supabase_url=os.environ["SUPABASE_URL"].rstrip("/"),
        supabase_publishable_key=os.environ["SUPABASE_PUBLISHABLE_KEY"],
        timezone=os.environ.get("ACCOUNTABLE_TIMEZONE") or None,
    )
