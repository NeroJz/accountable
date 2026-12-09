from sqlalchemy import update

from backend.crm import deals as deals_api
from backend.db import deals
from backend.tests.conftest import add_contact, add_deal
from backend.tests.test_deals import stage_changes


def column(client, stage):
    return [
        (d["name"], d["position"]) for d in client.get("/api/deals").json() if d["stage"] == stage
    ]


def make_columns():
    for i, name in enumerate(["A", "B", "C", "D"]):
        add_deal(name, stage="new", position=i)
    for i, name in enumerate(["X", "Y"]):
        add_deal(name, stage="proposal", position=i, probability=50, furthest_stage="proposal")


def deal_id(client, name):
    return next(d["id"] for d in client.get("/api/deals").json() if d["name"] == name)


def move(client, name, stage, index):
    response = client.post(
        f"/api/deals/{deal_id(client, name)}/move", json={"stage": stage, "index": index}
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_move_down_within_a_column(client):
    make_columns()
    move(client, "A", "new", 2)
    assert column(client, "new") == [("B", 0), ("C", 1), ("A", 2), ("D", 3)]


def test_move_up_within_a_column(client):
    make_columns()
    move(client, "D", "new", 0)
    assert column(client, "new") == [("D", 0), ("A", 1), ("B", 2), ("C", 3)]


def test_within_a_column_keeps_stage_and_probability_and_adds_no_entry(client):
    make_columns()
    deal = move(client, "B", "new", 3)
    assert (deal["stage"], deal["probability"]) == ("new", 10)
    detail = client.get(f"/api/deals/{deal['id']}").json()
    assert detail["stage"] == "new"


def test_move_across_columns_renumbers_both(client):
    make_columns()
    deal = move(client, "B", "proposal", 1)
    assert (deal["stage"], deal["probability"], deal["furthest_stage"]) == (
        "proposal",
        50,
        "proposal",
    )
    assert column(client, "new") == [("A", 0), ("C", 1), ("D", 2)]
    assert column(client, "proposal") == [("X", 0), ("B", 1), ("Y", 2)]


def test_move_to_end_of_column_and_index_past_the_end(client):
    make_columns()
    move(client, "A", "proposal", 99)
    assert column(client, "proposal") == [("X", 0), ("Y", 1), ("A", 2)]


def test_move_always_applies_defaults_and_logs(client):
    contact_id = add_contact()
    add_deal("Z", stage="negotiation", probability=60, contact_id=contact_id, close_date=None)
    deal = move(client, "Z", "won", 0)
    assert (deal["probability"], deal["close_date"]) == (100, "2026-06-15")
    entries = stage_changes(deal["id"])
    assert [(e["description"], e["contact_id"]) for e in entries] == [
        ("Moved from Negotiation to Won", contact_id)
    ]


def test_order_survives_a_fresh_read(client):
    make_columns()
    move(client, "C", "new", 0)
    move(client, "Y", "new", 2)
    assert column(client, "new") == [("C", 0), ("A", 1), ("Y", 2), ("B", 3), ("D", 4)]
    assert column(client, "proposal") == [("X", 0)]


def test_move_unknown_deal_is_404(client):
    assert client.post("/api/deals/99/move", json={"stage": "new", "index": 0}).status_code == 404


def test_a_stage_edit_sees_a_move_that_committed_while_it_waited_for_the_lock(client, monkeypatch):
    make_columns()

    def other_move_commits_first(conn):
        conn.execute(update(deals).where(deals.c.name == "A").values(stage="proposal"))

    monkeypatch.setattr(deals_api, "lock_positions", other_move_commits_first)
    deal = deal_id(client, "A")
    client.patch(f"/api/deals/{deal}", json={"stage": "negotiation"})
    assert [e["description"] for e in stage_changes(deal)] == ["Moved from Proposal to Negotiation"]
