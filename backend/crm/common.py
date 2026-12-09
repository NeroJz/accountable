"""Small helpers shared by the CRM resources."""

from typing import Annotated

from fastapi import HTTPException
from pydantic import BeforeValidator, StringConstraints
from sqlalchemy import Connection, Table, select


def _blank_to_none(value):
    if isinstance(value, str) and not value.strip():
        return None
    return value


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
"""A required name: blank is refused."""

OptionalText = Annotated[str | None, BeforeValidator(_blank_to_none)]
"""Optional text: blank is stored as null."""


def added(values: dict, user: str) -> dict:
    """Values for an insert, with who added it and who last changed it (U10)."""
    return values | {"created_by": user, "updated_by": user}


def changed(values: dict, user: str) -> dict:
    """Values for an update, with who changed it (U10)."""
    return values | {"updated_by": user}


def get_or_404(conn: Connection, table: Table, record_id: int, label: str) -> dict:
    """One row as a dict, or a 404 naming what was not found."""
    row = conn.execute(select(table).where(table.c.id == record_id)).mappings().first()
    if row is None:
        raise HTTPException(404, f"{label} not found")
    return dict(row)


def refuse_nulls(changes: dict, *required: str) -> None:
    """Refuse a PATCH that sets a required field to null, with a 422."""
    for field in required:
        if field in changes and changes[field] is None:
            raise HTTPException(422, f"{field} is required")


def require_link(conn: Connection, table: Table, record_id: int | None, label: str) -> None:
    """Refuse a link to a record that does not exist, with a 422."""
    if (
        record_id is not None
        and conn.scalar(select(table.c.id).where(table.c.id == record_id)) is None
    ):
        raise HTTPException(422, f"{label} not found")
