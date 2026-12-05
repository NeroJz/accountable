"""Contacts: the people we deal with, from leads to customers."""

from datetime import datetime
from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import Connection, delete, func, insert, select, update

from backend import clock
from backend.db import activities, connection, contacts, deals, organizations
from backend.crm.activities import Activity, delete_orphan_activities, timeline
from backend.crm.common import Name, OptionalText, get_or_404, refuse_nulls, require_link
from backend.crm.deals import Deal, list_deals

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
def list_contacts(status: Status | None = None, conn: Connection = Depends(connection)):
    query = _contacts_query().order_by(contacts.c.name)
    if status:
        query = query.where(contacts.c.status == status)
    return conn.execute(query).mappings().all()


@router.post("", status_code=201, response_model=Contact)
def create_contact(body: ContactIn, conn: Connection = Depends(connection)):
    require_link(conn, organizations, body.organization_id, "Organization")
    new_id = conn.execute(insert(contacts).values(**body.model_dump(), created_at=clock.now())).inserted_primary_key[0]
    return _get(conn, new_id)


@router.get("/{contact_id}", response_model=ContactDetail)
def get_contact(contact_id: int, conn: Connection = Depends(connection)):
    contact = _get(conn, contact_id)
    contact["organization"] = (
        {"id": contact["organization_id"], "name": contact["organization_name"]} if contact["organization_id"] else None
    )
    contact["deals"] = list_deals(conn, deals.c.contact_id == contact_id)
    contact["timeline"] = timeline(conn, activities.c.contact_id, contact_id)
    return contact


@router.patch("/{contact_id}", response_model=Contact)
def update_contact(contact_id: int, body: ContactPatch, conn: Connection = Depends(connection)):
    get_or_404(conn, contacts, contact_id, "Contact")
    changes = body.model_dump(exclude_unset=True)
    refuse_nulls(changes, "name", "status")
    require_link(conn, organizations, changes.get("organization_id"), "Organization")
    if changes:
        conn.execute(update(contacts).where(contacts.c.id == contact_id).values(**changes))
    return _get(conn, contact_id)


@router.get("/{contact_id}/delete-impact", response_model=DeleteImpact)
def contact_delete_impact(contact_id: int, conn: Connection = Depends(connection)):
    get_or_404(conn, contacts, contact_id, "Contact")
    deal_count = conn.scalar(select(func.count()).select_from(deals).where(deals.c.contact_id == contact_id))
    activity_count = conn.scalar(
        select(func.count())
        .select_from(activities)
        .where(activities.c.contact_id == contact_id, activities.c.deal_id.is_(None))
    )
    return {"deals": deal_count, "activities": activity_count}


@router.delete("/{contact_id}", status_code=204)
def delete_contact(contact_id: int, conn: Connection = Depends(connection)):
    """Delete a contact, unlinking its deals and activities, then drop activities left with no links (R8)."""
    get_or_404(conn, contacts, contact_id, "Contact")
    conn.execute(delete(contacts).where(contacts.c.id == contact_id))
    delete_orphan_activities(conn)
