"""Activities: notes, calls, emails and stage changes, with their follow-ups."""

from datetime import date, datetime
from typing import Literal

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from sqlalchemy import Connection, delete, insert, select, update

from backend import clock
from backend.auth import CurrentUser
from backend.crm import stages
from backend.crm.common import Name, added, changed, get_or_404, refuse_nulls, require_link
from backend.db import Conn, activities, contacts, deals

router = APIRouter(prefix="/activities", tags=["activities"])

LoggedType = Literal["note", "call", "email"]


class ActivityIn(BaseModel):
    type: LoggedType
    description: Name
    occurred_at: datetime | None = None
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: date | None = None
    done: bool = False


class ActivityPatch(BaseModel):
    type: LoggedType | None = None
    description: Name | None = None
    occurred_at: datetime | None = None
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: date | None = None
    done: bool | None = None


class Activity(BaseModel):
    id: int
    type: Literal["note", "call", "email", "stage_change"]
    description: str
    occurred_at: datetime
    contact_id: int | None
    contact_name: str | None
    deal_id: int | None
    deal_name: str | None
    follow_up_date: date | None
    done: bool
    from_stage: str | None
    to_stage: str | None
    created_by: str


def activities_query():
    """Activities with their contact and deal names, newest first."""
    return (
        select(activities, contacts.c.name.label("contact_name"), deals.c.name.label("deal_name"))
        .outerjoin(contacts, activities.c.contact_id == contacts.c.id)
        .outerjoin(deals, activities.c.deal_id == deals.c.id)
        .order_by(activities.c.occurred_at.desc(), activities.c.id.desc())
    )


def with_stages(row) -> dict:
    """An activity row, plus the stages a stage change moved between."""
    activity = dict(row)
    activity["from_stage"] = activity["to_stage"] = None
    if activity["type"] == "stage_change":
        labels = {label: stage for stage, label in stages.LABEL.items()}
        before, after = activity["description"].removeprefix("Moved from ").split(" to ")
        activity["from_stage"], activity["to_stage"] = labels[before], labels[after]
    return activity


def list_activities(conn: Connection, *where, limit: int | None = None) -> list[dict]:
    """Activities matching the conditions, newest first."""
    return [
        with_stages(r)
        for r in conn.execute(activities_query().where(*where).limit(limit)).mappings()
    ]


def timeline(conn: Connection, column, record_id: int) -> list[dict]:
    """Everything linked to one contact or deal, newest first (A3)."""
    return list_activities(conn, column == record_id)


def delete_orphan_activities(conn: Connection) -> None:
    """Delete activities left with neither a contact nor a deal (R8)."""
    conn.execute(
        delete(activities).where(activities.c.contact_id.is_(None), activities.c.deal_id.is_(None))
    )


def _get(conn: Connection, activity_id: int) -> dict:
    get_or_404(conn, activities, activity_id, "Activity")
    return list_activities(conn, activities.c.id == activity_id)[0]


def _editable(conn: Connection, activity_id: int) -> dict:
    activity = get_or_404(conn, activities, activity_id, "Activity")
    if activity["type"] == "stage_change":
        raise HTTPException(422, "Stage changes can't be edited or deleted")
    return activity


def _check_links(conn: Connection, contact_id: int | None, deal_id: int | None) -> None:
    if contact_id is None and deal_id is None:
        raise HTTPException(422, "Link the activity to a contact or a deal")
    require_link(conn, contacts, contact_id, "Contact")
    require_link(conn, deals, deal_id, "Deal")


@router.post("", status_code=201, response_model=Activity)
def create_activity(body: ActivityIn, conn: Conn, user: CurrentUser):
    _check_links(conn, body.contact_id, body.deal_id)
    values = body.model_dump()
    values["occurred_at"] = values["occurred_at"] or clock.now()
    new_id = conn.execute(
        insert(activities)
        .values(**added(values, user), created_at=clock.now())
        .returning(activities.c.id)
    ).scalar_one()
    return _get(conn, new_id)


@router.patch("/{activity_id}", response_model=Activity)
def update_activity(activity_id: int, body: ActivityPatch, conn: Conn, user: CurrentUser):
    activity = _editable(conn, activity_id)
    changes = body.model_dump(exclude_unset=True)
    refuse_nulls(changes, "type", "description", "occurred_at", "done")
    _check_links(
        conn,
        changes.get("contact_id", activity["contact_id"]),
        changes.get("deal_id", activity["deal_id"]),
    )
    if changes:
        conn.execute(
            update(activities)
            .where(activities.c.id == activity_id)
            .values(**changed(changes, user))
        )
    return _get(conn, activity_id)


@router.delete("/{activity_id}", status_code=204)
def delete_activity(activity_id: int, conn: Conn):
    _editable(conn, activity_id)
    conn.execute(delete(activities).where(activities.c.id == activity_id))
