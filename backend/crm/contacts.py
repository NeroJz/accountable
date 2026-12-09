"""Contacts: the people we deal with, from leads to customers."""

from datetime import datetime
from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import Connection, delete, func, insert, select, update

from backend import clock
from backend.auth import CurrentUser
from backend.crm.activities import Activity, delete_orphan_activities, timeline
from backend.crm.common import (
    Name,
    OptionalText,
    added,
    changed,
    get_or_404,
    refuse_nulls,
    require_link,
)
from backend.crm.deals import Deal, list_deals
from backend.db import Conn, activities, contacts, deals, organizations

router = APIRouter(prefix="/contacts", tags=["contacts"])

Status = Literal["lead", "qualified", "customer"]


class ContactIn(BaseModel):
    name: Name
    email: OptionalText = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: Status = "lead"


class ContactPatch(BaseModel):
    name: Name | None = None
    email: OptionalText = None
    phone: OptionalText = None
    job_title: OptionalText = None
    organization_id: int | None = None
    status: Status | None = None


class Contact(BaseModel):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    organization_id: int | None
    organization_name: str | None
    status: Status
    created_at: datetime
    created_by: str


class OrganizationRef(BaseModel):
    id: int
    name: str


class ContactDetail(Contact):
    organization: OrganizationRef | None
    deals: list[Deal]
    timeline: list[Activity]


class DeleteImpact(BaseModel):
    deals: int
    activities: int


def _contacts_query():
    return select(contacts, organizations.c.name.label("organization_name")).outerjoin(
        organizations, contacts.c.organization_id == organizations.c.id
    )


def _get(conn: Connection, contact_id: int) -> dict:
    get_or_404(conn, contacts, contact_id, "Contact")
    return dict(conn.execute(_contacts_query().where(contacts.c.id == contact_id)).mappings().one())


@router.get("", response_model=list[Contact])
def list_contacts(conn: Conn, status: Status | None = None):
    query = _contacts_query().order_by(contacts.c.name)
    if status:
        query = query.where(contacts.c.status == status)
    return conn.execute(query).mappings().all()


@router.post("", status_code=201, response_model=Contact)
def create_contact(body: ContactIn, conn: Conn, user: CurrentUser):
    require_link(conn, organizations, body.organization_id, "Organization")
    new_id = conn.execute(
        insert(contacts)
        .values(**added(body.model_dump(), user), created_at=clock.now())
        .returning(contacts.c.id)
    ).scalar_one()
    return _get(conn, new_id)


@router.get("/{contact_id}", response_model=ContactDetail)
def get_contact(contact_id: int, conn: Conn):
    contact = _get(conn, contact_id)
    contact["organization"] = (
        {"id": contact["organization_id"], "name": contact["organization_name"]}
        if contact["organization_id"]
        else None
    )
    contact["deals"] = list_deals(conn, deals.c.contact_id == contact_id)
    contact["timeline"] = timeline(conn, activities.c.contact_id, contact_id)
    return contact


@router.patch("/{contact_id}", response_model=Contact)
def update_contact(contact_id: int, body: ContactPatch, conn: Conn, user: CurrentUser):
    get_or_404(conn, contacts, contact_id, "Contact")
    changes = body.model_dump(exclude_unset=True)
    refuse_nulls(changes, "name", "status")
    require_link(conn, organizations, changes.get("organization_id"), "Organization")
    if changes:
        conn.execute(
            update(contacts).where(contacts.c.id == contact_id).values(**changed(changes, user))
        )
    return _get(conn, contact_id)


@router.get("/{contact_id}/delete-impact", response_model=DeleteImpact)
def contact_delete_impact(contact_id: int, conn: Conn):
    get_or_404(conn, contacts, contact_id, "Contact")
    deal_count = conn.scalar(
        select(func.count()).select_from(deals).where(deals.c.contact_id == contact_id)
    )
    activity_count = conn.scalar(
        select(func.count())
        .select_from(activities)
        .where(activities.c.contact_id == contact_id, activities.c.deal_id.is_(None))
    )
    return {"deals": deal_count, "activities": activity_count}


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Conn):
    """Delete a contact, unlinking its deals and activities, then drop activities left with no links (R8)."""
    get_or_404(conn, contacts, contact_id, "Contact")
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
    delete_orphan_activities(conn)
