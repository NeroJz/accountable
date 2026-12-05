from datetime import datetime

from backend import db
from backend.tests.conftest import NOW, add_activity, add_contact, add_deal, row


def log(client, **values):
    response = client.post(
        "/api/activities", json={"type": "call", "description": "Called"} | values
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_log_on_a_contact_defaults_to_now(client):
    contact_id = add_contact("Ann")
    activity = log(client, contact_id=contact_id, follow_up_date="2026-06-20")
    assert activity["occurred_at"] == NOW.isoformat()
    assert activity["contact_name"] == "Ann"
    assert activity["deal_id"] is None
    assert activity["follow_up_date"] == "2026-06-20"
    assert activity["done"] is False


def test_log_on_a_deal_and_on_both(client):
    contact_id = add_contact()
    deal_id = add_deal("Big deal", contact_id=contact_id)
    assert log(client, deal_id=deal_id)["deal_name"] == "Big deal"
    both = log(
        client,
        deal_id=deal_id,
        contact_id=contact_id,
        type="email",
        occurred_at="2026-06-14T09:15:00",
    )
    assert (both["contact_id"], both["deal_id"], both["type"]) == (contact_id, deal_id, "email")
    assert both["occurred_at"] == "2026-06-14T09:15:00"


def test_needs_a_description_a_link_and_a_logged_type(client):
    contact_id = add_contact()
    assert (
        client.post(
            "/api/activities", json={"type": "call", "description": " ", "contact_id": contact_id}
        ).status_code
        == 422
    )
    assert (
        client.post("/api/activities", json={"type": "call", "description": "Hi"}).status_code
        == 422
    )
    assert (
        client.post(
            "/api/activities",
            json={"type": "stage_change", "description": "Hi", "contact_id": contact_id},
        ).status_code
        == 422
    )
    assert (
        client.post(
            "/api/activities", json={"type": "call", "description": "Hi", "deal_id": 99}
        ).status_code
        == 422
    )


def test_edit_mark_done_and_delete(client):
    activity = log(client, contact_id=add_contact(), follow_up_date="2026-06-20")
    edited = client.patch(
        f"/api/activities/{activity['id']}", json={"description": "Called back", "type": "note"}
    ).json()
    assert (edited["description"], edited["type"]) == ("Called back", "note")
    assert (
        client.patch(f"/api/activities/{activity['id']}", json={"done": True}).json()["done"]
        is True
    )
    assert client.delete(f"/api/activities/{activity['id']}").status_code == 204
    assert row(db.activities, activity["id"]) is None


def test_edit_cannot_remove_both_links(client):
    activity = log(client, contact_id=add_contact())
    assert (
        client.patch(f"/api/activities/{activity['id']}", json={"contact_id": None}).status_code
        == 422
    )


def test_stage_change_entries_refuse_edit_and_delete(client):
    entry = add_activity("Moved from New to Qualified", type="stage_change", deal_id=add_deal())
    assert client.patch(f"/api/activities/{entry}", json={"description": "x"}).status_code == 422
    assert client.delete(f"/api/activities/{entry}").status_code == 422
    assert row(db.activities, entry) is not None


def test_timelines_are_newest_first_and_include_stage_changes(client):
    contact_id = add_contact("Ann")
    deal_id = add_deal("Big deal", contact_id=contact_id, organization_id=None)
    add_activity("Old call", contact_id=contact_id, occurred_at=datetime(2026, 6, 1, 9))
    add_activity("Deal note", type="note", deal_id=deal_id, occurred_at=datetime(2026, 6, 10, 9))
    client.post(f"/api/deals/{deal_id}/move", json={"stage": "qualified", "index": 0})

    deal_timeline = client.get(f"/api/deals/{deal_id}").json()["timeline"]
    assert [e["description"] for e in deal_timeline] == ["Moved from New to Qualified", "Deal note"]
    assert (deal_timeline[0]["from_stage"], deal_timeline[0]["to_stage"]) == ("new", "qualified")
    assert deal_timeline[0]["contact_name"] == "Ann"

    contact_timeline = client.get(f"/api/contacts/{contact_id}").json()["timeline"]
    assert [e["description"] for e in contact_timeline] == [
        "Moved from New to Qualified",
        "Old call",
    ]
    assert contact_timeline[0]["deal_name"] == "Big deal"


def test_deleting_the_deal_removes_activities_left_with_no_links(client):
    contact_id = add_contact()
    deal_id = add_deal(contact_id=contact_id)
    deal_only = log(client, deal_id=deal_id)
    both = log(client, deal_id=deal_id, contact_id=contact_id)
    client.delete(f"/api/deals/{deal_id}")
    assert row(db.activities, deal_only["id"]) is None
    assert row(db.activities, both["id"])["deal_id"] is None
    assert [e["id"] for e in client.get(f"/api/contacts/{contact_id}").json()["timeline"]] == [
        both["id"]
    ]
