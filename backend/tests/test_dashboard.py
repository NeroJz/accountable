"""Dashboard figures against a small hand-made dataset, with today fixed at 15 Jun 2026."""

from datetime import date, datetime

import pytest

from backend.tests.conftest import add_activity, add_contact, add_deal


@pytest.fixture
def data():
    d = date
    add_deal("New A", stage="new", value=10000, probability=10, furthest_stage="new")
    add_deal("Qual A", stage="qualified", value=20000, probability=25, furthest_stage="qualified")
    add_deal("Prop A", stage="proposal", value=40000, probability=50, furthest_stage="proposal")
    add_deal("Neg A", stage="negotiation", value=8000, probability=80, furthest_stage="negotiation")
    add_deal("Back to New", stage="new", value=2000, probability=10, furthest_stage="proposal")
    add_deal(
        "Won June",
        stage="won",
        value=30000,
        probability=100,
        close_date=d(2026, 6, 3),
        furthest_stage="negotiation",
    )
    add_deal(
        "Won June 2",
        stage="won",
        value=5000,
        probability=100,
        close_date=d(2026, 6, 15),
        furthest_stage="proposal",
    )
    add_deal(
        "Won May early",
        stage="won",
        value=12000,
        probability=100,
        close_date=d(2026, 5, 10),
        furthest_stage="new",
    )
    add_deal(
        "Won May late",
        stage="won",
        value=7000,
        probability=100,
        close_date=d(2026, 5, 20),
        furthest_stage="new",
    )
    add_deal(
        "Won last July",
        stage="won",
        value=1000,
        probability=100,
        close_date=d(2025, 7, 1),
        furthest_stage="new",
    )
    add_deal(
        "Won too old",
        stage="won",
        value=900,
        probability=100,
        close_date=d(2025, 6, 30),
        furthest_stage="new",
    )
    add_deal(
        "Lost June",
        stage="lost",
        value=6000,
        probability=0,
        close_date=d(2026, 6, 1),
        furthest_stage="qualified",
    )
    add_deal(
        "Lost Feb",
        stage="lost",
        value=4000,
        probability=0,
        close_date=d(2026, 2, 11),
        furthest_stage="new",
    )


def get(client):
    response = client.get("/api/dashboard")
    assert response.status_code == 200, response.text
    return response.json()


def test_headline_counts_only_open_stages(client, data):
    h = get(client)["headline"]
    assert h["open_count"] == 5
    assert h["open_value"] == 80000
    assert h["expected_revenue"] == 1000 + 5000 + 20000 + 6400 + 200


def test_revenue_and_deals_won_this_month_and_last(client, data):
    h = get(client)["headline"]
    assert h["revenue_this_month"] == 35000
    assert h["revenue_last_month_to_date"] == 12000
    assert (h["won_this_month"], h["lost_this_month"], h["won_last_month"]) == (2, 1, 2)


def test_twelve_months_including_this_one(client, data):
    body = get(client)
    months = body["months"]
    assert [m["month"] for m in months][:2] == ["2025-07", "2025-08"]
    assert months[-1]["month"] == "2026-06"
    assert len(months) == 12
    by_month = {m["month"]: m for m in months}
    assert by_month["2026-06"] == {"month": "2026-06", "revenue": 35000, "won": 2, "lost": 1}
    assert by_month["2026-05"] == {"month": "2026-05", "revenue": 19000, "won": 2, "lost": 0}
    assert by_month["2026-02"] == {"month": "2026-02", "revenue": 0, "won": 0, "lost": 1}
    assert by_month["2025-07"]["revenue"] == 1000
    assert body["revenue_12_months"] == 55000


def test_open_stage_totals_for_the_donut(client, data):
    stages = {s["stage"]: s for s in get(client)["open_stages"]}
    assert list(stages) == ["new", "qualified", "proposal", "negotiation"]
    assert stages["new"] == {"stage": "new", "count": 2, "value": 12000, "expected_revenue": 1200}
    assert stages["negotiation"]["expected_revenue"] == 6400


def test_funnel_counts_every_stage_reached(client, data):
    funnel = {f["stage"]: f["value"] for f in get(client)["funnel"]}
    won = 30000 + 5000 + 12000 + 7000 + 1000 + 900
    assert list(funnel) == ["new", "qualified", "proposal", "negotiation", "won"]
    assert funnel["won"] == won
    assert funnel["new"] == 10000 + 20000 + 40000 + 8000 + 2000 + 6000 + 4000 + won
    assert funnel["qualified"] == 20000 + 40000 + 8000 + 2000 + 6000 + won
    assert funnel["proposal"] == 40000 + 8000 + 2000 + won
    assert funnel["negotiation"] == 8000 + won


def test_follow_ups_overdue_and_next_seven_days(client):
    contact_id = add_contact()
    add_activity("Overdue", contact_id=contact_id, follow_up_date=date(2026, 6, 14))
    add_activity("Old overdue", contact_id=contact_id, follow_up_date=date(2026, 6, 1))
    add_activity("Done overdue", contact_id=contact_id, follow_up_date=date(2026, 6, 10), done=True)
    add_activity("Due today", contact_id=contact_id, follow_up_date=date(2026, 6, 15))
    add_activity("In a week", contact_id=contact_id, follow_up_date=date(2026, 6, 22))
    add_activity("Too far", contact_id=contact_id, follow_up_date=date(2026, 6, 23))
    add_activity("No follow-up", contact_id=contact_id)
    follow_ups = get(client)["follow_ups"]
    assert [a["description"] for a in follow_ups["overdue"]] == ["Old overdue", "Overdue"]
    assert [a["description"] for a in follow_ups["upcoming"]] == ["Due today", "In a week"]


def test_ten_latest_entries(client):
    contact_id = add_contact()
    for day in range(1, 13):
        add_activity(f"Day {day}", contact_id=contact_id, occurred_at=datetime(2026, 6, day, 9))
    recent = get(client)["recent"]
    assert [a["description"] for a in recent] == [f"Day {day}" for day in range(12, 2, -1)]


def test_empty_database(client):
    body = get(client)
    assert body["headline"]["open_value"] == 0
    assert len(body["months"]) == 12
    assert body["recent"] == []
