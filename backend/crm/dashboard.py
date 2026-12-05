"""The dashboard: every figure, follow-up and recent entry in one response (D1 to D8)."""

import calendar
from datetime import date, timedelta

from fastapi import APIRouter
from pydantic import BaseModel
from sqlalchemy import select

from backend import clock
from backend.crm import stages
from backend.crm.activities import Activity, list_activities
from backend.db import Conn, activities, deals

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


class StageTotal(BaseModel):
    stage: str
    count: int
    value: int
    expected_revenue: float


class Month(BaseModel):
    month: str
    revenue: int
    won: int
    lost: int


class Headline(BaseModel):
    open_count: int
    open_value: int
    expected_revenue: float
    revenue_this_month: int
    revenue_last_month_to_date: int
    won_this_month: int
    lost_this_month: int
    won_last_month: int


class FunnelStep(BaseModel):
    stage: str
    value: int


class FollowUps(BaseModel):
    overdue: list[Activity]
    upcoming: list[Activity]


class Dashboard(BaseModel):
    today: date
    headline: Headline
    open_stages: list[StageTotal]
    months: list[Month]
    revenue_12_months: int
    funnel: list[FunnelStep]
    follow_ups: FollowUps
    recent: list[Activity]


def month_start(day: date, months_back: int = 0) -> date:
    """The first day of the month months_back before day's month."""
    index = day.year * 12 + day.month - 1 - months_back
    return date(index // 12, index % 12 + 1, 1)


def same_day_last_month(day: date) -> date:
    """The same day of last month, or that month's last day if it is shorter."""
    start = month_start(day, 1)
    return start.replace(day=min(day.day, calendar.monthrange(start.year, start.month)[1]))


@router.get("", response_model=Dashboard)
def dashboard(conn: Conn):
    today = clock.today()
    rows = [dict(r) for r in conn.execute(select(deals)).mappings()]
    open_deals = [d for d in rows if stages.is_open(d["stage"])]
    closed = lambda stage, start, end: [
        d
        for d in rows
        if d["stage"] == stage and d["close_date"] and start <= d["close_date"] <= end
    ]
    this_month, last_month = month_start(today), month_start(today, 1)
    won_this_month = closed("won", this_month, today)

    open_stages = [
        {
            "stage": stage,
            "count": len(in_stage := [d for d in open_deals if d["stage"] == stage]),
            "value": sum(d["value"] for d in in_stage),
            "expected_revenue": sum(d["value"] * d["probability"] / 100 for d in in_stage),
        }
        for stage in stages.OPEN_STAGES
    ]

    months: list[dict] = []
    for back in range(11, -1, -1):
        start = month_start(today, back)
        end = month_start(today, back - 1) - timedelta(days=1)
        won = closed("won", start, end)
        months.append(
            {
                "month": start.strftime("%Y-%m"),
                "revenue": sum(d["value"] for d in won),
                "won": len(won),
                "lost": len(closed("lost", start, end)),
            }
        )

    reached = lambda d, i: d["stage"] == "won" or stages.OPEN_STAGES.index(d["furthest_stage"]) >= i
    funnel = [
        {"stage": stage, "value": sum(d["value"] for d in rows if reached(d, i))}
        for i, stage in enumerate(stages.OPEN_STAGES)
    ] + [{"stage": "won", "value": sum(d["value"] for d in rows if d["stage"] == "won")}]

    pending = (activities.c.follow_up_date.is_not(None), activities.c.done.is_(False))
    by_due = lambda items: sorted(items, key=lambda a: (a["follow_up_date"], a["id"]))

    return {
        "today": today,
        "headline": {
            "open_count": len(open_deals),
            "open_value": sum(d["value"] for d in open_deals),
            "expected_revenue": sum(d["value"] * d["probability"] / 100 for d in open_deals),
            "revenue_this_month": sum(d["value"] for d in won_this_month),
            "revenue_last_month_to_date": sum(
                d["value"] for d in closed("won", last_month, same_day_last_month(today))
            ),
            "won_this_month": len(won_this_month),
            "lost_this_month": len(closed("lost", this_month, today)),
            "won_last_month": len(closed("won", last_month, this_month - timedelta(days=1))),
        },
        "open_stages": open_stages,
        "months": months,
        "revenue_12_months": sum(m["revenue"] for m in months),
        "funnel": funnel,
        "follow_ups": {
            "overdue": by_due(list_activities(conn, *pending, activities.c.follow_up_date < today)),
            "upcoming": by_due(
                list_activities(
                    conn,
                    *pending,
                    activities.c.follow_up_date >= today,
                    activities.c.follow_up_date <= today + timedelta(days=7),
                )
            ),
        },
        "recent": list_activities(conn, limit=10),
    }
