"""Sample data, relative to today, with a fixed random seed. Run with `python -m backend.seed`."""

import os
import random
from datetime import date, datetime, time, timedelta

from sqlalchemy import Connection, delete, insert, select

from backend import clock, db
from backend.crm import stages

ORGANIZATIONS = [
    ("Northwind Traders", "northwind.example.com", "Retail"),
    ("Brightline Software", "brightline.example.com", "Software"),
    ("Harbor Logistics", "harborlogistics.example.com", "Logistics"),
    ("Cedar Health Partners", "cedarhealth.example.com", "Healthcare"),
    ("Summit Manufacturing", "summitmfg.example.com", "Manufacturing"),
    ("Bluewater Capital", "bluewatercap.example.com", "Finance"),
    ("Juniper Hotels", "juniperhotels.example.com", "Hospitality"),
    ("Atlas Freight", "atlasfreight.example.com", "Logistics"),
    ("Pinecrest Clinics", "pinecrest.example.com", "Healthcare"),
    ("Kestrel Analytics", "kestrel.example.com", "Software"),
    ("Granite Works", "graniteworks.example.com", "Manufacturing"),
    ("Maple Street Market", "maplestreet.example.com", "Retail"),
]

PEOPLE = [
    ("Maya Chen", "Head of Operations"),
    ("Daniel Okafor", "CFO"),
    ("Sofia Rossi", "Procurement Lead"),
    ("James Whitaker", "IT Director"),
    ("Priya Natarajan", "VP Sales"),
    ("Lucas Moreau", "Operations Manager"),
    ("Hannah Becker", "Office Manager"),
    ("Omar Haddad", "CTO"),
    ("Grace Kim", "Finance Director"),
    ("Tom Gallagher", "Purchasing Manager"),
    ("Aisha Bello", "General Manager"),
    ("Ethan Park", "Product Owner"),
    ("Chloe Martin", "Marketing Lead"),
    ("Ravi Shah", "Head of IT"),
    ("Elena Petrova", "COO"),
    ("Noah Fischer", "Warehouse Manager"),
    ("Zara Ahmed", "Practice Manager"),
    ("Ben Carter", "Controller"),
    ("Isabel Duarte", "Director of Nursing"),
    ("Leo Novak", "Plant Manager"),
    ("Mia Thompson", "Buyer"),
    ("Kenji Watanabe", "Engineering Lead"),
    ("Olivia Brooks", "Guest Services Director"),
    ("Sam Rivera", "Fleet Manager"),
    ("Nina Larsen", "Data Lead"),
    ("Arjun Mehta", "Analyst"),
    ("Laura Schmidt", "CEO"),
    ("Victor Alvarez", "Supply Chain Lead"),
    ("Emma Wilson", "Store Manager"),
    ("Felix Wagner", "Founder"),
    ("Ruth Adeyemi", "Head of Finance"),
    ("Marco Bianchi", "Regional Director"),
    ("Julia Novak", "Consultant"),
    ("Oscar Lindqvist", "Freelance Advisor"),
    ("Tessa Grant", "Partner"),
    ("Hugo Laurent", "Investor"),
]

DEAL_KINDS = [
    "annual licence",
    "fleet tracking rollout",
    "support renewal",
    "onboarding package",
    "data platform",
    "POS upgrade",
    "training programme",
    "analytics add-on",
    "hardware refresh",
    "consulting retainer",
    "expansion seats",
    "pilot project",
    "integration work",
    "security review",
    "multi-site rollout",
]

NOTES = {
    "call": [
        "Discovery call about current process",
        "Walked through pricing options",
        "Checked in on rollout progress",
        "Call to confirm budget for next quarter",
        "Answered questions on the contract terms",
        "Quick catch-up on timelines",
    ],
    "email": [
        "Sent proposal and pricing sheet",
        "Shared case study from a similar customer",
        "Followed up on open questions",
        "Sent meeting notes and next steps",
        "Emailed revised quote",
        "Sent onboarding checklist",
    ],
    "note": [
        "Decision maker is the CFO; needs sign-off by month end",
        "Prefers phone over email",
        "Competitor also in the running",
        "Budget approved, waiting on legal",
        "Happy with support so far",
        "Wants a demo for the wider team",
    ],
}

FOLLOW_UPS = [
    "Send updated proposal",
    "Book a demo with the team",
    "Call to confirm the decision",
    "Chase signed contract",
    "Check in after the trial",
    "Share references",
    "Confirm delivery dates",
    "Prepare renewal quote",
    "Introduce support lead",
    "Follow up on budget approval",
]

WON_PER_MONTH = [1, 1, 1, 2, 1, 2, 2, 2, 3, 3, 3, 2]
LOST_MONTHS = [11, 9, 7, 6, 4, 3, 1, 0]
OPEN_COUNTS = {"new": 4, "qualified": 4, "proposal": 4, "negotiation": 3}


def at(day: date, rng: random.Random) -> datetime:
    """A working-hours time on a day, but never after this minute."""
    moment = datetime.combine(day, time(rng.randint(8, 17), rng.choice([0, 15, 30, 45])))
    # The app records times to the minute, so an entry logged now must not sort below sample data.
    return min(moment, clock.now().replace(second=0, microsecond=0))


def path_to(final: str, rng: random.Random) -> list[str]:
    """A stage history ending at final, starting at the stage the deal was created in."""
    if stages.is_open(final):
        reached = stages.OPEN_STAGES[: stages.OPEN_STAGES.index(final) + 1]
        return reached[rng.randint(max(0, len(reached) - 3), len(reached) - 1) :]
    last_open = rng.choice(["qualified", "proposal", "negotiation", "negotiation"])
    return path_to(last_open, rng) + [final]


SAMPLE = {"created_by": "Sample data", "updated_by": "Sample data"}


def empty(conn: Connection) -> None:
    for table in (db.activities, db.deals, db.contacts, db.organizations):
        conn.execute(delete(table))


def seed(conn: Connection) -> None:
    """Empty the tables and fill them with fresh sample data."""
    rng = random.Random(7)
    empty(conn)
    org_ids = insert_organizations(conn, rng)
    contact_ids, contacts_by_org = insert_contacts(conn, org_ids, rng)
    activity_rows = insert_deals(conn, plan_deals(rng), org_ids, contacts_by_org, rng)
    open_deals = conn.execute(
        select(db.deals.c.id, db.deals.c.contact_id).where(db.deals.c.stage.in_(stages.OPEN_STAGES))
    ).all()
    activity_rows += notes(open_deals, contact_ids, rng)
    activity_rows += follow_ups(open_deals, rng)
    for entry in activity_rows:
        entry["created_at"] = entry["occurred_at"]
        entry |= SAMPLE
    conn.execute(insert(db.activities), activity_rows)


def insert_organizations(conn: Connection, rng: random.Random) -> list[int]:
    org_ids = []
    for name, website, industry in ORGANIZATIONS:
        created = clock.now() - timedelta(days=rng.randint(200, 400))
        org_ids.append(
            conn.execute(
                insert(db.organizations)
                .values(
                    name=name,
                    website=website,
                    industry=industry,
                    notes=None,
                    created_at=created,
                    **SAMPLE,
                )
                .returning(db.organizations.c.id)
            ).scalar_one()
        )
    return org_ids


def insert_contacts(
    conn: Connection, org_ids: list[int], rng: random.Random
) -> tuple[list[int], dict[int, list[int]]]:
    """Insert the people, the last three without an organization. Returns all ids and ids by organization."""
    contacts_by_org: dict[int, list[int]] = {org_id: [] for org_id in org_ids}
    contact_ids = []
    statuses = ["lead", "qualified", "customer"]
    for i, (name, job_title) in enumerate(PEOPLE):
        org_id = org_ids[i % len(org_ids)] if i < len(PEOPLE) - 3 else None
        first, last = name.lower().split(" ")
        domain = ORGANIZATIONS[org_ids.index(org_id)][1] if org_id else "mail.example.com"
        contact_id = conn.execute(
            insert(db.contacts)
            .values(
                name=name,
                email=f"{first}.{last}@{domain}",
                phone=f"+1 555 {rng.randint(100, 999)} {rng.randint(1000, 9999)}",
                job_title=job_title,
                organization_id=org_id,
                status=statuses[i % 3],
                created_at=clock.now() - timedelta(days=rng.randint(30, 300)),
                **SAMPLE,
            )
            .returning(db.contacts.c.id)
        ).scalar_one()
        contact_ids.append(contact_id)
        if org_id:
            contacts_by_org[org_id].append(contact_id)
    return contact_ids, contacts_by_org


def plan_deals(rng: random.Random) -> list[tuple[str, date, int]]:
    """The (stage, close date, growth) of each deal: won and lost over the past year, then open ones, five late."""
    today = clock.today()
    plans = []
    for months_back, count in enumerate(reversed(WON_PER_MONTH)):
        for _ in range(count):
            plans.append(("won", close_day(today, months_back, rng), 11 - months_back))
    for months_back in LOST_MONTHS:
        plans.append(("lost", close_day(today, months_back, rng), 11 - months_back))
    late_left = 5
    for stage, count in OPEN_COUNTS.items():
        for _ in range(count):
            if late_left and stage != "new":
                close = today - timedelta(days=rng.randint(3, 25))
                late_left -= 1
            else:
                close = today + timedelta(days=rng.randint(5, 120))
            plans.append((stage, close, 8))
    return plans


def insert_deals(
    conn: Connection,
    plans: list[tuple[str, date, int]],
    org_ids: list[int],
    contacts_by_org: dict[int, list[int]],
    rng: random.Random,
) -> list[dict]:
    """Insert the planned deals in board order. Returns their stage-change activities."""
    positions = {stage: 0 for stage in stages.STAGES}
    used_names: set[str] = set()
    activity_rows = []
    # Open columns soonest close first; Won and Lost newest first.
    board_order = lambda plan: plan[1].toordinal() * (1 if stages.is_open(plan[0]) else -1)
    for stage, close, growth in sorted(plans, key=board_order):
        org_id = rng.choice(org_ids)
        contact_id = rng.choice(contacts_by_org[org_id]) if contacts_by_org[org_id] else None
        path = path_to(stage, rng)
        org_word = ORGANIZATIONS[org_ids.index(org_id)][0].split(" ")[0]
        deal_name = f"{org_word} {rng.choice([k for k in DEAL_KINDS if f'{org_word} {k}' not in used_names])}"
        used_names.add(deal_name)
        if stage == "new" and rng.random() < 0.5:
            path = ["new"]
        value = round(rng.randint(3000, 50000 + growth * 6000) / 500) * 500
        end = min(close, clock.today()) if stages.is_open(stage) else close
        created = end - timedelta(days=rng.randint(15, 70))
        changes = stage_changes(path, created, end, close, contact_id, rng)
        deal_id = conn.execute(
            insert(db.deals)
            .values(
                name=deal_name,
                organization_id=org_id,
                contact_id=contact_id,
                stage=stage,
                value=value,
                probability=stages.PROBABILITY[stage],
                close_date=close,
                position=positions[stage],
                furthest_stage=furthest_on(path),
                created_at=at(created, rng),
                **SAMPLE,
            )
            .returning(db.deals.c.id)
        ).scalar_one()
        positions[stage] += 1
        activity_rows += [entry | {"deal_id": deal_id} for entry in changes]
    return activity_rows


def furthest_on(path: list[str]) -> str:
    """The furthest open stage a deal reached along its stage path."""
    furthest = path[0] if stages.is_open(path[0]) else "new"
    for after in path[1:]:
        furthest = stages.furthest_stage(furthest, after)
    return furthest


def stage_changes(
    path: list[str],
    created: date,
    end: date,
    close: date,
    contact_id: int | None,
    rng: random.Random,
) -> list[dict]:
    """One stage-change activity per step along path, between created and end; a closing step lands on close."""
    change_days = sorted(
        created + timedelta(days=rng.randint(1, max(1, (end - created).days))) for _ in path[1:]
    )
    if not stages.is_open(path[-1]):
        change_days[-1] = close
    return [
        {
            "type": "stage_change",
            "description": f"Moved from {stages.LABEL[before]} to {stages.LABEL[after]}",
            "occurred_at": at(day, rng),
            "contact_id": contact_id,
            "deal_id": None,
            "follow_up_date": None,
            "done": False,
        }
        for before, after, day in zip(path, path[1:], change_days)
    ]


def notes(open_deals, contact_ids: list[int], rng: random.Random) -> list[dict]:
    """Calls, emails and notes over the last 90 days, half on open deals and half on contacts alone."""
    today, rows = clock.today(), []
    for i in range(46):
        kind = rng.choice(["call", "email", "note"])
        if i % 2 == 0 and open_deals:
            deal_id, contact_id = rng.choice(open_deals)
        else:
            deal_id, contact_id = None, rng.choice(contact_ids)
        rows.append(
            {
                "type": kind,
                "description": rng.choice(NOTES[kind]),
                "occurred_at": at(today - timedelta(days=rng.randint(0, 90)), rng),
                "contact_id": contact_id,
                "deal_id": deal_id,
                "follow_up_date": None,
                "done": False,
            }
        )
    return rows


def follow_ups(open_deals, rng: random.Random) -> list[dict]:
    """Follow-ups on open deals: some overdue, some upcoming, some done."""
    today, rows = clock.today(), []
    follow_up_offsets = [(-1, False), (-3, False), (-6, False), (-10, False)]
    follow_up_offsets += [(0, False), (1, False), (2, False), (4, False), (5, False), (7, False)]
    follow_up_offsets += [(-2, True), (-8, True), (-15, True), (-20, True), (-30, True)]
    for i, (offset, done) in enumerate(follow_up_offsets):
        deal_id, contact_id = open_deals[i % len(open_deals)]
        due = today + timedelta(days=offset)
        rows.append(
            {
                "type": rng.choice(["call", "email", "note"]),
                "description": FOLLOW_UPS[i % len(FOLLOW_UPS)],
                "occurred_at": at(min(due, today) - timedelta(days=rng.randint(2, 10)), rng),
                "contact_id": contact_id,
                "deal_id": deal_id,
                "follow_up_date": due,
                "done": done,
            }
        )
    return rows


def close_day(today: date, months_back: int, rng: random.Random) -> date:
    """A random day in the month months_back before today's, never after today."""
    index = today.year * 12 + today.month - 1 - months_back
    start = date(index // 12, index % 12 + 1, 1)
    next_start = date((index + 1) // 12, (index + 1) % 12 + 1, 1)
    last = min(next_start - timedelta(days=1), today)
    return start + timedelta(days=rng.randint(0, (last - start).days))


def main() -> None:
    """Reset a SQLite database to sample data. Any other database is refused and left alone (G2)."""
    if db.engine.dialect.name != "sqlite" or not os.environ.get("DATABASE_URL"):
        raise SystemExit("npm run seed only works on a SQLite DATABASE_URL. Nothing was changed.")
    db.migrate()
    with db.engine.begin() as conn:
        seed(conn)
    print(f"Seeded sample data into {db.engine.url.database}")


if __name__ == "__main__":
    main()
