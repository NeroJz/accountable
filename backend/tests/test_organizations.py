from backend import db
from backend.tests.conftest import add_activity, add_contact, add_deal, add_org, row


def test_create_and_get(client):
    response = client.post(
        "/api/organizations", json={"name": "  Northwind  ", "website": "", "industry": "Retail"}
    )
    assert response.status_code == 201
    org = response.json()
    assert org["name"] == "Northwind"
    assert org["website"] is None
    assert org["industry"] == "Retail"
    assert client.get(f"/api/organizations/{org['id']}").json()["name"] == "Northwind"


def test_name_is_required(client):
    assert client.post("/api/organizations", json={"name": "  "}).status_code == 422
    assert client.post("/api/organizations", json={"industry": "Retail"}).status_code == 422
    org_id = add_org()
    assert client.patch(f"/api/organizations/{org_id}", json={"name": ""}).status_code == 422


def test_list_with_counts(client):
    org_id = add_org("Acme")
    add_org("Beta")
    add_contact(organization_id=org_id)
    add_contact(organization_id=org_id)
    add_deal(organization_id=org_id)
    rows = client.get("/api/organizations").json()
    assert [(r["name"], r["contact_count"], r["deal_count"]) for r in rows] == [
        ("Acme", 2, 1),
        ("Beta", 0, 0),
    ]


def test_get_includes_contacts_and_deals(client):
    org_id = add_org()
    add_contact("Zed", organization_id=org_id)
    add_contact("Amy", organization_id=org_id)
    add_contact("Other")
    add_deal(organization_id=org_id)
    org = client.get(f"/api/organizations/{org_id}").json()
    assert [c["name"] for c in org["contacts"]] == ["Amy", "Zed"]
    assert [d["name"] for d in org["deals"]] == ["Big deal"]


def test_update(client):
    org_id = add_org(industry="Retail")
    response = client.patch(f"/api/organizations/{org_id}", json={"notes": "Key account"})
    assert response.json()["notes"] == "Key account"
    assert response.json()["industry"] == "Retail"


def test_missing_is_404(client):
    assert client.get("/api/organizations/99").status_code == 404
    assert client.patch("/api/organizations/99", json={"name": "X"}).status_code == 404
    assert client.delete("/api/organizations/99").status_code == 404


def test_delete_impact_counts(client):
    org_id = add_org()
    contact_id = add_contact(organization_id=org_id)
    add_deal(organization_id=org_id)
    add_activity(contact_id=contact_id)
    assert client.get(f"/api/organizations/{org_id}/delete-impact").json() == {
        "contacts": 1,
        "deals": 1,
        "activities": 0,
    }


def test_delete_unlinks_contacts_and_deals(client):
    org_id = add_org()
    contact_id = add_contact(organization_id=org_id)
    deal_id = add_deal(organization_id=org_id, contact_id=contact_id)
    activity_id = add_activity(contact_id=contact_id)
    assert client.delete(f"/api/organizations/{org_id}").status_code == 204
    assert client.get(f"/api/organizations/{org_id}").status_code == 404
    assert row(db.contacts, contact_id)["organization_id"] is None
    assert row(db.deals, deal_id)["organization_id"] is None
    assert row(db.deals, deal_id)["contact_id"] == contact_id
    assert row(db.activities, activity_id) is not None


def test_null_name_is_refused(client):
    org_id = add_org()
    assert client.patch(f"/api/organizations/{org_id}", json={"name": None}).status_code == 422
