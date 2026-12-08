# Spec: Accountable

This spec describes Accountable as it stands today: what it does, the rules it follows and how it's built. It is the source of truth for the product. Each change to the product updates this spec, so it always matches the code. The stack is in `docs/TECH_STACK.md`. This file is the summary of the whole product; the detail is in one file per area in `docs/specs/`.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a complete sales CRM for a small team, shared on the web: a private Salesforce that does the everyday CRM essentials really well. It is sharp, modern and professional, and a pleasure to use.

Everyone signs in and works on the same records, and each record shows who added it. A search box in the top bar finds any organization, contact or deal, and a menu under the user's initials holds the theme and signing out.

It has five sections:

- **Dashboard**, the landing page: how sales are going at a glance.
- **Organizations**: the companies we do business with.
- **Contacts**: the people we deal with, including leads and customers.
- **Deals**: the potential sales.
- **Pipeline**: the deals as cards on a board, one column per stage.

It keeps four kinds of record:

- **Organization**: a company we do business with. It has many contacts and many deals.
- **Contact**: a person we deal with, with a status of lead, qualified or customer. A lead is a contact with the lead status, so there's no separate list of leads.
- **Deal**: a potential sale, at one of six stages: New, Qualified, Proposal, Negotiation, Won or Lost. Values are in US dollars.
- **Activity**: something that happened, or needs to happen, with a contact or deal: a note, call or email, optionally with a follow-up date. Stage changes are recorded as activities too.

### Users and systems

- A small team, using one shared Accountable in their browsers every day. Everyone can do everything.
- Supabase provides sign-in and the Postgres database, with a separate project for development. Render hosts the app.

### Constraints

- It runs on Render's free plan, and on a developer's computer with one documented command that works on Mac, Linux and Windows. Using it needs an internet connection, for Supabase. The tests need none.
- Every change is kept: it's still there after a browser refresh and after a restart, and the rest of the team sees it.
- One documented command resets a local SQLite database to the sample data. It never resets Postgres.
- Light and dark themes, or the device's own setting, light by default, designed for a laptop or desktop screen, 1280 px wide and up.
- The look follows Accountable's brand guidelines (the `brand` skill in `.claude/skills/brand/`), which take priority over any general design guidance.

### Not included

A sign-up page; roles and permissions; signing in with Google or magic links; password reset; live updates while someone else is editing; moving data from a local SQLite file to Supabase; a layout for phones; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.

## Index

Each requirement has an ID that tests and `docs/STATUS.md` can refer to.

| File | Covers | Requirements |
|---|---|---|
| `docs/specs/general.md` | General behaviour and sample data | G1-G9 |
| `docs/specs/accounts.md` | Sign-in, who added what, the user menu | U1-U12 |
| `docs/specs/search.md` | The search box in the top bar | S1-S6 |
| `docs/specs/design.md` | Theme, colour tokens, type, layout, forms, copy | M1-M6 |
| `docs/specs/records.md` | Deleting, linked-record dropdowns, record pages | R8, R9 |
| `docs/specs/tables.md` | The Organizations, Contacts and Deals tables | T1-T7 |
| `docs/specs/organizations.md` | Organizations: rules, data, API | R1 |
| `docs/specs/contacts.md` | Contacts: rules, data, API | R2 |
| `docs/specs/deals.md` | Deals and stages: rules, data, API, stage colours | R3-R7, R10-R13 |
| `docs/specs/pipeline.md` | The board: rules, API, look | P1-P9 |
| `docs/specs/activities.md` | Activities and timelines: rules, data, API | A1-A5 |
| `docs/specs/dashboard.md` | Dashboard: figures, charts, Today column | D1-D8 |
| `docs/specs/architecture.md` | Architecture, libraries, data and API conventions, frontend structure |  |
| `docs/specs/tooling.md` | Commands, hooks, CI and tests |  |
| `docs/specs/deployment.md` | Settings, Render, running the built app | H1-H6 |
