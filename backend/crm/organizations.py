"""Organizations: the companies we do business with."""

from datetime import datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import Connection, delete, func, insert, select, update

from backend import clock
from backend.db import connection, contacts, deals, organizations
from backend.crm.common import Name, OptionalText, get_or_404, refuse_nulls
from backend.crm.deals import Deal, list_deals

router = APIRouter(prefix="/organizations", tags=["organizations"])


class OrganizationIn(BaseModel):
    name: Name
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None


class OrganizationPatch(BaseModel):
    name: Name | None = None
    website: OptionalText = None
    industry: OptionalText = None
    notes: OptionalText = None


class Organization(BaseModel):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    created_at: datetime


class OrganizationRow(Organization):
    contact_count: int
    deal_count: int


class LinkedContact(BaseModel):
    id: int
    name: str
    job_title: str | None
    email: str | None
    status: str


class OrganizationDetail(Organization):
    contacts: list[LinkedContact]
    deals: list[Deal]


class DeleteImpact(BaseModel):
    contacts: int
    deals: int
    activities: int


def _count(table, column):
    return select(func.count()).select_from(table).where(column == organizations.c.id).scalar_subquery()


@router.get("", response_model=list[OrganizationRow])
def list_organizations(conn: Connection = Depends(connection)):
    query = select(
        organizations,
        _count(contacts, contacts.c.organization_id).label("contact_count"),
        _count(deals, deals.c.organization_id).label("deal_count"),
    ).order_by(organizations.c.name)
    return conn.execute(query).mappings().all()


@router.post("", status_code=201, response_model=Organization)
def create_organization(body: OrganizationIn, conn: Connection = Depends(connection)):
    new_id = conn.execute(insert(organizations).values(**body.model_dump(), created_at=clock.now())).inserted_primary_key[0]
    return get_or_404(conn, organizations, new_id, "Organization")


@router.get("/{org_id}", response_model=OrganizationDetail)
def get_organization(org_id: int, conn: Connection = Depends(connection)):
    org = get_or_404(conn, organizations, org_id, "Organization")
    org["contacts"] = conn.execute(
        select(contacts).where(contacts.c.organization_id == org_id).order_by(contacts.c.name)
    ).mappings().all()
    org["deals"] = list_deals(conn, deals.c.organization_id == org_id)
    return org


@router.patch("/{org_id}", response_model=Organization)
def update_organization(org_id: int, body: OrganizationPatch, conn: Connection = Depends(connection)):
    get_or_404(conn, organizations, org_id, "Organization")
    changes = body.model_dump(exclude_unset=True)
    refuse_nulls(changes, "name")
    if changes:
        conn.execute(update(organizations).where(organizations.c.id == org_id).values(**changes))
    return get_or_404(conn, organizations, org_id, "Organization")


@router.get("/{org_id}/delete-impact", response_model=DeleteImpact)
def organization_delete_impact(org_id: int, conn: Connection = Depends(connection)):
    get_or_404(conn, organizations, org_id, "Organization")
    count = lambda table: conn.scalar(select(func.count()).select_from(table).where(table.c.organization_id == org_id))
    return {"contacts": count(contacts), "deals": count(deals), "activities": 0}


@router.delete("/{org_id}", status_code=204)
def delete_organization(org_id: int, conn: Connection = Depends(connection)):
    """Delete an organization. Its contacts and deals are kept, unlinked by the foreign keys (R8)."""
    get_or_404(conn, organizations, org_id, "Organization")
    conn.execute(delete(organizations).where(organizations.c.id == org_id))
