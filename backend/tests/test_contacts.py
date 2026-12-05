from backend import db
from backend.tests.conftest import add_activity, add_contact, add_deal, add_org, row


def test_create_starts_as_lead(client):
    org_id = add_org("Acme")
    response = client.post(
        "/api/contacts",
        json={"name": "Ann Lee", "organization_id": org_id, "email": "ann@acme.com"},
    )
    assert response.status_code == 201
    contact = response.json()
    assert contact["status"] == "lead"
    assert contact["organization_name"] == "Acme"
    assert contact["phone"] is None


def test_organization_is_optional(client):
    contact = client.post("/api/contacts", json={"name": "Solo"}).json()
    assert contact["organization_id"] is None
    assert contact["organization_name"] is None


def test_name_is_required(client):
    assert client.post("/api/contacts", json={"name": ""}).status_code == 422


def test_bad_status_and_unknown_organization_are_refused(client):
    assert client.post("/api/contacts", json={"name": "A", "status": "friend"}).status_code == 422
    assert (
        client.post("/api/contacts", json={"name": "A", "organization_id": 99}).status_code == 422
    )


def test_filter_by_status(client):
    add_contact("Lea", status="lead")
    add_contact("Quinn", status="qualified")
    add_contact("Cass", status="customer")
    names = lambda url: [c["name"] for c in client.get(url).json()]
    assert names("/api/contacts") == ["Cass", "Lea", "Quinn"]
    assert names("/api/contacts?status=lead") == ["Lea"]
    assert names("/api/contacts?status=qualified") == ["Quinn"]
    assert names("/api/contacts?status=customer") == ["Cass"]


def test_get_includes_organization_and_deals(client):
    org_id = add_org("Acme")
    contact_id = add_contact(organization_id=org_id)
    add_deal(contact_id=contact_id)
    contact = client.get(f"/api/contacts/{contact_id}").json()
    assert contact["organization"] == {"id": org_id, "name": "Acme"}
    assert [d["name"] for d in contact["deals"]] == ["Big deal"]


def test_update(client):
    contact_id = add_contact()
    response = client.patch(
        f"/api/contacts/{contact_id}", json={"status": "customer", "job_title": "CFO"}
    )
    assert response.json()["status"] == "customer"
    assert response.json()["job_title"] == "CFO"
    assert response.json()["name"] == "Ann Lee"


def test_clear_organization(client):
    contact_id = add_contact(organization_id=add_org())
    assert (
        client.patch(f"/api/contacts/{contact_id}", json={"organization_id": None}).json()[
            "organization_id"
        ]
        is None
    )


def test_delete_impact_counts(client):
    contact_id = add_contact()
    deal_id = add_deal(contact_id=contact_id)
    add_activity(contact_id=contact_id)
    add_activity(contact_id=contact_id, deal_id=deal_id)
    assert client.get(f"/api/contacts/{contact_id}/delete-impact").json() == {
        "deals": 1,
        "activities": 1,
    }


def test_delete_unlinks_and_removes_orphan_activities(client):
    contact_id = add_contact()
    deal_id = add_deal(contact_id=contact_id)
    orphan = add_activity(contact_id=contact_id)
    shared = add_activity(contact_id=contact_id, deal_id=deal_id)
    assert client.delete(f"/api/contacts/{contact_id}").status_code == 204
    assert row(db.deals, deal_id)["contact_id"] is None
    assert row(db.activities, orphan) is None
    assert row(db.activities, shared)["contact_id"] is None
    assert row(db.activities, shared)["deal_id"] == deal_id


def test_null_name_or_status_is_refused(client):
    contact_id = add_contact()
    assert client.patch(f"/api/contacts/{contact_id}", json={"name": None}).status_code == 422
    assert client.patch(f"/api/contacts/{contact_id}", json={"status": None}).status_code == 422
