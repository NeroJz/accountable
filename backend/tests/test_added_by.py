"""Who added and who last changed each record (U10, U11, U12)."""

import pytest

from backend import db
from backend.tests.conftest import USER, add_contact, add_deal, add_org, row

OTHER = "other@example.com"
SAMPLE = "Sample data"


def who(table, record_id):
    record = row(table, record_id)
    return record["created_by"], record["updated_by"]


@pytest.fixture
def other(sign_in):
    return sign_in(OTHER)


def test_creating_sets_both_fields_for_every_resource(client):
    org = client.post("/api/organizations", json={"name": "Acme"}).json()["id"]
    contact = client.post("/api/contacts", json={"name": "Ann"}).json()["id"]
    deal = client.post(
        "/api/deals", json={"name": "D", "organization_id": org, "stage": "new", "value": 1}
    ).json()["id"]
    activity = client.post(
        "/api/activities", json={"type": "note", "description": "hi", "deal_id": deal}
    ).json()["id"]
    for table, record_id in (
        (db.organizations, org),
        (db.contacts, contact),
        (db.deals, deal),
        (db.activities, activity),
    ):
        assert who(table, record_id) == (USER, USER)


def test_editing_changes_only_updated_by_for_every_resource(client, other):
    org = client.post("/api/organizations", json={"name": "Acme"}).json()["id"]
    contact = client.post("/api/contacts", json={"name": "Ann"}).json()["id"]
    deal = client.post(
        "/api/deals", json={"name": "D", "organization_id": org, "stage": "new", "value": 1}
    ).json()["id"]
    activity = client.post(
        "/api/activities", json={"type": "note", "description": "hi", "deal_id": deal}
    ).json()["id"]
    other.patch(f"/api/organizations/{org}", json={"name": "Acme 2"})
    other.patch(f"/api/contacts/{contact}", json={"name": "Ann 2"})
    other.patch(f"/api/deals/{deal}", json={"name": "D2"})
    other.patch(f"/api/activities/{activity}", json={"description": "edited"})
    for table, record_id in (
        (db.organizations, org),
        (db.contacts, contact),
        (db.deals, deal),
        (db.activities, activity),
    ):
        assert who(table, record_id) == (USER, OTHER)


def test_marking_a_follow_up_done_sets_updated_by(client, other):
    deal = add_deal()
    activity = client.post(
        "/api/activities",
        json={"type": "call", "description": "x", "deal_id": deal, "follow_up_date": "2026-06-16"},
    ).json()["id"]
    other.patch(f"/api/activities/{activity}", json={"done": True})
    assert who(db.activities, activity) == (USER, OTHER)


def test_moving_a_deal_stamps_only_the_moved_deal(other):
    first = add_deal("First", position=0)
    second = add_deal("Second", position=1)
    third = add_deal("Third", position=2)
    other.post(f"/api/deals/{third}/move", json={"stage": "new", "index": 0})
    assert who(db.deals, third) == (SAMPLE, OTHER)
    assert who(db.deals, first) == (SAMPLE, SAMPLE)
    assert who(db.deals, second) == (SAMPLE, SAMPLE)
    assert row(db.deals, first)["position"] == 1


def test_moving_to_another_stage_stamps_the_deal_and_not_either_column(other):
    stay = add_deal("Stays", stage="qualified", furthest_stage="qualified", position=0)
    moved = add_deal("Moves", position=0)
    waiting = add_deal("Waiting", position=1)
    other.post(f"/api/deals/{moved}/move", json={"stage": "qualified", "index": 0})
    assert who(db.deals, moved) == (SAMPLE, OTHER)
    assert who(db.deals, stay) == (SAMPLE, SAMPLE)
    assert who(db.deals, waiting) == (SAMPLE, SAMPLE)


def test_a_stage_change_entry_is_added_by_whoever_changed_the_stage(client, other):
    deal = add_deal(created_by=USER, updated_by=USER)
    other.patch(f"/api/deals/{deal}", json={"stage": "proposal"})
    client.post(f"/api/deals/{deal}/move", json={"stage": "negotiation", "index": 0})
    changes = [
        e
        for e in client.get(f"/api/deals/{deal}").json()["timeline"]
        if e["type"] == "stage_change"
    ]
    assert [e["created_by"] for e in reversed(changes)] == [OTHER, USER]


def test_records_unlinked_by_a_delete_keep_their_stamps(client):
    org = add_org()
    contact = add_contact(organization_id=org, created_by=USER, updated_by=USER)
    deal = add_deal(organization_id=org, created_by=USER, updated_by=USER)
    assert client.delete(f"/api/organizations/{org}").status_code == 204
    assert who(db.contacts, contact) == (USER, USER)
    assert who(db.deals, deal) == (USER, USER)


def test_responses_carry_created_by_and_never_updated_by(client, other):
    org = client.post("/api/organizations", json={"name": "Acme"}).json()
    contact = client.post("/api/contacts", json={"name": "Ann"}).json()
    deal = client.post(
        "/api/deals", json={"name": "D", "organization_id": org["id"], "stage": "new", "value": 1}
    ).json()
    activity = client.post(
        "/api/activities", json={"type": "note", "description": "hi", "deal_id": deal["id"]}
    ).json()
    other.patch(f"/api/deals/{deal['id']}", json={"name": "D2"})
    responses = [org, contact, deal, activity]
    responses += client.get("/api/organizations").json() + client.get("/api/contacts").json()
    responses += client.get("/api/deals").json()
    detail = client.get(f"/api/deals/{deal['id']}").json()
    responses += [detail, client.get(f"/api/organizations/{org['id']}").json()]
    responses += detail["timeline"] + client.get("/api/dashboard").json()["recent"]
    for body in responses:
        assert body["created_by"] == USER
        assert "updated_by" not in body


def test_dashboard_today_column_activities_carry_created_by(client):
    deal = add_deal()
    client.post(
        "/api/activities",
        json={"type": "call", "description": "x", "deal_id": deal, "follow_up_date": "2026-06-15"},
    )
    upcoming = client.get("/api/dashboard").json()["follow_ups"]["upcoming"]
    assert [a["created_by"] for a in upcoming] == [USER]
