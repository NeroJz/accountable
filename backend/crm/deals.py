"""Deals: potential sales, their stages and their place on the pipeline board."""

from datetime import date, datetime
from typing import Annotated, Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field
from sqlalchemy import Connection, delete, func, insert, select, update

from backend import clock
from backend.auth import CurrentUser
from backend.crm import stages
from backend.crm.activities import Activity, delete_orphan_activities, timeline
from backend.crm.common import Name, added, changed, get_or_404, refuse_nulls, require_link
from backend.db import Conn, activities, contacts, deals, lock_positions, organizations

router = APIRouter(prefix="/deals", tags=["deals"])

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Value = Annotated[int, Field(ge=0)]
Probability = Annotated[int, Field(ge=0, le=100)]


class DealIn(BaseModel):
    name: Name
    organization_id: int
    contact_id: int | None = None
    stage: Stage
    value: Value
    probability: Probability | None = None
    close_date: date | None = None


class DealPatch(BaseModel):
    name: Name | None = None
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage | None = None
    value: Value | None = None
    probability: Probability | None = None
    close_date: date | None = None


class Move(BaseModel):
    stage: Stage
    index: Annotated[int, Field(ge=0)]


class Deal(BaseModel):
    id: int
    name: str
    organization_id: int | None
    organization_name: str | None
    contact_id: int | None
    contact_name: str | None
    stage: Stage
    value: int
    probability: int
    close_date: date | None
    position: int
    furthest_stage: str
    created_at: datetime
    created_by: str
    expected_revenue: float
    late: bool


class DealDetail(Deal):
    timeline: list[Activity]


class DeleteImpact(BaseModel):
    activities: int


def deals_query():
    """Deals with their organization and contact names, in board order."""
    return (
        select(
            deals,
            organizations.c.name.label("organization_name"),
            contacts.c.name.label("contact_name"),
        )
        .outerjoin(organizations, deals.c.organization_id == organizations.c.id)
        .outerjoin(contacts, deals.c.contact_id == contacts.c.id)
        .order_by(deals.c.position, deals.c.id)
    )


def with_figures(row) -> dict:
    """A deal row plus its expected revenue (R7) and late flag (R6)."""
    deal = dict(row)
    deal["expected_revenue"] = deal["value"] * deal["probability"] / 100
    deal["late"] = (
        stages.is_open(deal["stage"])
        and deal["close_date"] is not None
        and deal["close_date"] < clock.today()
    )
    return deal


def list_deals(conn: Connection, *where) -> list[dict]:
    """Deals matching the conditions, with their figures."""
    return [with_figures(r) for r in conn.execute(deals_query().where(*where)).mappings()]


def get_deal(conn: Connection, deal_id: int) -> dict:
    get_or_404(conn, deals, deal_id, "Deal")
    return list_deals(conn, deals.c.id == deal_id)[0]


def place(conn: Connection, deal_id: int, stage: str, index: int) -> None:
    """Put a deal at index in its stage's column and renumber that column from 0."""
    others = list(
        conn.scalars(
            select(deals.c.id)
            .where(deals.c.stage == stage, deals.c.id != deal_id)
            .order_by(deals.c.position, deals.c.id)
        )
    )
    others.insert(min(index, len(others)), deal_id)
    for position, other_id in enumerate(others):
        conn.execute(update(deals).where(deals.c.id == other_id).values(position=position))


def renumber(conn: Connection, stage: str) -> None:
    """Renumber a column from 0 with no gaps, keeping its order."""
    ids = conn.scalars(
        select(deals.c.id).where(deals.c.stage == stage).order_by(deals.c.position, deals.c.id)
    ).all()
    for position, deal_id in enumerate(ids):
        conn.execute(update(deals).where(deals.c.id == deal_id).values(position=position))


def change_stage(conn: Connection, deal: dict, new_stage: str, changes: dict, user: str) -> dict:
    """Apply a stage change to the values being saved (R4, R5, Concern 7) and log it (A4).

    changes holds the values the user is saving; a probability or close date in it was set
    by hand and wins over the stage's default.
    """
    if "probability" not in changes:
        changes["probability"] = stages.PROBABILITY[new_stage]
    if not stages.is_open(new_stage) and "close_date" not in changes:
        changes["close_date"] = clock.today()
    changes["furthest_stage"] = stages.furthest_stage(deal["furthest_stage"], new_stage)
    conn.execute(
        insert(activities).values(
            **added({}, user),
            type="stage_change",
            description=f"Moved from {stages.LABEL[deal['stage']]} to {stages.LABEL[new_stage]}",
            occurred_at=clock.now(),
            contact_id=changes.get("contact_id", deal["contact_id"]),
            deal_id=deal["id"],
            done=False,
            created_at=clock.now(),
        )
    )
    return changes


@router.get("", response_model=list[Deal])
def list_all_deals(conn: Conn):
    return list_deals(conn)


@router.post("", status_code=201, response_model=Deal)
def create_deal(body: DealIn, conn: Conn, user: CurrentUser):
    lock_positions(conn)
    require_link(conn, organizations, body.organization_id, "Organization")
    require_link(conn, contacts, body.contact_id, "Contact")
    values = body.model_dump()
    if values["probability"] is None:
        values["probability"] = stages.PROBABILITY[body.stage]
    if values["close_date"] is None and not stages.is_open(body.stage):
        values["close_date"] = clock.today()
    furthest = body.stage if stages.is_open(body.stage) else "new"
    new_id = conn.execute(
        insert(deals)
        .values(
            **added(values, user),
            position=-1,
            furthest_stage=furthest,
            created_at=clock.now(),
        )
        .returning(deals.c.id)
    ).scalar_one()
    place(conn, new_id, body.stage, 0)
    return get_deal(conn, new_id)


@router.get("/{deal_id}", response_model=DealDetail)
def read_deal(deal_id: int, conn: Conn):
    return get_deal(conn, deal_id) | {"timeline": timeline(conn, activities.c.deal_id, deal_id)}


@router.patch("/{deal_id}", response_model=Deal)
def update_deal(deal_id: int, body: DealPatch, conn: Conn, user: CurrentUser):
    deal = get_or_404(conn, deals, deal_id, "Deal")
    changes = body.model_dump(exclude_unset=True)
    refuse_nulls(changes, "name", "organization_id", "stage", "value", "probability")
    require_link(conn, organizations, changes.get("organization_id"), "Organization")
    require_link(conn, contacts, changes.get("contact_id"), "Contact")
    new_stage = changes.get("stage", deal["stage"])
    if new_stage != deal["stage"]:
        lock_positions(conn)
        changes = change_stage(conn, deal, new_stage, changes, user)
    if changes:
        conn.execute(update(deals).where(deals.c.id == deal_id).values(**changed(changes, user)))
    if new_stage != deal["stage"]:
        place(conn, deal_id, new_stage, 0)
        renumber(conn, deal["stage"])
    return get_deal(conn, deal_id)


@router.post("/{deal_id}/move", response_model=Deal)
def move_deal(deal_id: int, body: Move, conn: Conn, user: CurrentUser):
    """Move a deal to a stage and a place in its column. A stage change always applies the defaults."""
    lock_positions(conn)
    deal = get_or_404(conn, deals, deal_id, "Deal")
    changes = {}
    if body.stage != deal["stage"]:
        changes = change_stage(conn, deal, body.stage, {}, user) | {"stage": body.stage}
    conn.execute(update(deals).where(deals.c.id == deal_id).values(**changed(changes, user)))
    place(conn, deal_id, body.stage, body.index)
    if body.stage != deal["stage"]:
        renumber(conn, deal["stage"])
    return get_deal(conn, deal_id)


@router.get("/{deal_id}/delete-impact", response_model=DeleteImpact)
def deal_delete_impact(deal_id: int, conn: Conn):
    get_or_404(conn, deals, deal_id, "Deal")
    count = conn.scalar(
        select(func.count())
        .select_from(activities)
        .where(activities.c.deal_id == deal_id, activities.c.contact_id.is_(None))
    )
    return {"activities": count}


@router.delete("/{deal_id}", status_code=204)
def delete_deal(deal_id: int, conn: Conn):
    lock_positions(conn)
    """Delete a deal, unlinking its activities, then drop activities left with no links (R8)."""
    deal = get_or_404(conn, deals, deal_id, "Deal")
    conn.execute(delete(deals).where(deals.c.id == deal_id))
    delete_orphan_activities(conn)
    renumber(conn, deal["stage"])
