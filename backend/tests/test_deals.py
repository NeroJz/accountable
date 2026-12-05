from datetime import date

from sqlalchemy import select

from backend import db
from backend.tests.conftest import TODAY, add_activity, add_contact, add_deal, add_org, row


def new_deal(client, **values):
    body = {
        "name": "Big deal",
        "organization_id": add_org(),
        "stage": "proposal",
        "value": 48000,
    } | values
    response = client.post("/api/deals", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def stage_changes(deal_id):
    with db.engine.connect() as conn:
        rows = conn.execute(
            select(db.activities).where(
                db.activities.c.deal_id == deal_id, db.activities.c.type == "stage_change"
            )
        ).mappings()
        return [dict(r) for r in rows]


def test_create_takes_stage_probability_and_adds_no_stage_change(client):
    contact_id = add_contact("Ann")
    deal = new_deal(client, contact_id=contact_id)
    assert deal["probability"] == 50
    assert deal["organization_name"] == "Acme"
    assert deal["contact_name"] == "Ann"
    assert deal["expected_revenue"] == 24000
    assert deal["furthest_stage"] == "proposal"
    assert stage_changes(deal["id"]) == []


def test_create_with_own_probability(client):
    assert new_deal(client, probability=60)["probability"] == 60


def test_required_fields_and_value(client):
    org_id = add_org()
    base = {"name": "D", "organization_id": org_id, "stage": "new", "value": 0}
    assert client.post("/api/deals", json=base).status_code == 201
    for field in ("name", "organization_id", "stage", "value"):
        assert (
            client.post(
                "/api/deals", json={k: v for k, v in base.items() if k != field}
            ).status_code
            == 422
        )
    assert client.post("/api/deals", json=base | {"value": -1}).status_code == 422
    assert client.post("/api/deals", json=base | {"name": " "}).status_code == 422
    assert client.post("/api/deals", json=base | {"probability": 101}).status_code == 422
    assert client.post("/api/deals", json=base | {"stage": "maybe"}).status_code == 422
    deal_id = client.get("/api/deals").json()[0]["id"]
    assert client.patch(f"/api/deals/{deal_id}", json={"organization_id": None}).status_code == 422


def test_late_flag(client):
    org_id = add_org()
    yesterday = date(2026, 6, 14)
    late = add_deal("Late", organization_id=org_id, stage="proposal", close_date=yesterday)
    add_deal("Due today", organization_id=org_id, stage="proposal", close_date=TODAY)
    add_deal("Won late", organization_id=org_id, stage="won", close_date=yesterday)
    add_deal("No date", organization_id=org_id)
    flags = {d["name"]: d["late"] for d in client.get("/api/deals").json()}
    assert flags == {"Late": True, "Due today": False, "Won late": False, "No date": False}
    assert client.get(f"/api/deals/{late}").json()["late"] is True


def test_expected_revenue(client):
    deal_id = add_deal(value=10000, probability=25)
    assert client.get(f"/api/deals/{deal_id}").json()["expected_revenue"] == 2500


def test_stage_change_applies_default_probability(client):
    deal = new_deal(client)
    updated = client.patch(f"/api/deals/{deal['id']}", json={"stage": "negotiation"}).json()
    assert updated["probability"] == 75
    assert updated["close_date"] is None


def test_won_and_lost_get_todays_date(client):
    deal = new_deal(client, close_date="2026-09-01")
    won = client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"}).json()
    assert (won["probability"], won["close_date"]) == (100, "2026-06-15")
    lost = client.patch(f"/api/deals/{new_deal(client)['id']}", json={"stage": "lost"}).json()
    assert (lost["probability"], lost["close_date"]) == (0, "2026-06-15")


def test_create_in_won_gets_todays_date(client):
    assert new_deal(client, stage="won")["close_date"] == "2026-06-15"


def test_hand_set_values_in_the_same_save_win(client):
    deal = new_deal(client, close_date="2026-09-01")
    form = {
        k: deal[k]
        for k in ("name", "organization_id", "contact_id", "value", "probability", "close_date")
    }
    updated = client.patch(
        f"/api/deals/{deal['id']}",
        json=form | {"stage": "won", "probability": 90, "close_date": "2026-06-10"},
    ).json()
    assert (updated["probability"], updated["close_date"]) == (90, "2026-06-10")


def test_values_not_sent_take_the_defaults(client):
    deal = new_deal(client, close_date="2026-09-01")
    form = {k: deal[k] for k in ("name", "organization_id", "contact_id", "value")}
    updated = client.patch(f"/api/deals/{deal['id']}", json=form | {"stage": "won"}).json()
    assert (updated["probability"], updated["close_date"]) == (100, "2026-06-15")


def test_hand_set_values_equal_to_the_stored_ones_win(client):
    deal = new_deal(client, close_date="2026-01-10")
    updated = client.patch(
        f"/api/deals/{deal['id']}",
        json={"stage": "won", "probability": 50, "close_date": "2026-01-10"},
    ).json()
    assert (updated["probability"], updated["close_date"]) == (50, "2026-01-10")


def test_null_probability_is_refused(client):
    deal = new_deal(client)
    assert client.patch(f"/api/deals/{deal['id']}", json={"probability": None}).status_code == 422


def test_moving_back_to_open_keeps_the_date(client):
    deal = new_deal(client)
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "lost"})
    reopened = client.patch(f"/api/deals/{deal['id']}", json={"stage": "proposal"}).json()
    assert (reopened["probability"], reopened["close_date"]) == (50, "2026-06-15")


def test_a_hand_set_probability_is_kept_until_the_stage_changes(client):
    deal = new_deal(client)
    assert (
        client.patch(f"/api/deals/{deal['id']}", json={"probability": 65}).json()["probability"]
        == 65
    )
    assert client.patch(f"/api/deals/{deal['id']}", json={"value": 1}).json()["probability"] == 65
    assert stage_changes(deal["id"]) == []


def test_stage_change_adds_one_entry_linked_to_main_contact(client):
    contact_id = add_contact()
    deal = new_deal(client, contact_id=contact_id)
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "negotiation"})
    entries = stage_changes(deal["id"])
    assert len(entries) == 1
    assert entries[0]["description"] == "Moved from Proposal to Negotiation"
    assert entries[0]["contact_id"] == contact_id
    client.patch(f"/api/deals/{deal['id']}", json={"stage": "negotiation"})
    assert len(stage_changes(deal["id"])) == 1


def test_furthest_stage_only_moves_forward(client):
    deal = new_deal(client, stage="qualified")
    furthest = lambda stage: client.patch(f"/api/deals/{deal['id']}", json={"stage": stage}).json()[
        "furthest_stage"
    ]
    assert furthest("negotiation") == "negotiation"
    assert furthest("new") == "negotiation"
    assert furthest("lost") == "negotiation"
    assert furthest("won") == "negotiation"


def test_edited_deal_goes_to_top_of_new_column(client):
    org_id = add_org()
    first = new_deal(client, organization_id=org_id, stage="negotiation")
    second = new_deal(client, organization_id=org_id, stage="negotiation")
    mover = new_deal(client, organization_id=org_id, stage="new")
    client.patch(f"/api/deals/{mover['id']}", json={"stage": "negotiation"})
    column = [d["id"] for d in client.get("/api/deals").json() if d["stage"] == "negotiation"]
    assert column == [mover["id"], second["id"], first["id"]]


def test_new_deal_goes_to_top_of_its_column(client):
    org_id = add_org()
    first = new_deal(client, organization_id=org_id)
    second = new_deal(client, organization_id=org_id)
    assert [d["id"] for d in client.get("/api/deals").json()] == [second["id"], first["id"]]


def test_delete_impact_and_delete(client):
    contact_id = add_contact()
    deal_id = add_deal(contact_id=contact_id)
    orphan = add_activity(deal_id=deal_id)
    shared = add_activity(deal_id=deal_id, contact_id=contact_id)
    assert client.get(f"/api/deals/{deal_id}/delete-impact").json() == {"activities": 1}
    assert client.delete(f"/api/deals/{deal_id}").status_code == 204
    assert client.get(f"/api/deals/{deal_id}").status_code == 404
    assert row(db.activities, orphan) is None
    assert row(db.activities, shared)["deal_id"] is None
    assert row(db.contacts, contact_id) is not None
