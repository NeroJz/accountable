"""The Accountable FastAPI app."""

from contextlib import asynccontextmanager

from fastapi import FastAPI

from backend import db, seed
from backend.crm import activities, contacts, dashboard, deals, organizations


@asynccontextmanager
async def lifespan(_app: FastAPI):
    db.migrate()
    with db.engine.begin() as conn:
        if seed.is_empty(conn):
            seed.seed(conn)
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)
for module in (organizations, contacts, deals, activities, dashboard):
    app.include_router(module.router, prefix="/api")


@app.get("/api/health")
def health() -> dict:
    """Report that the backend is up."""
    return {"status": "ok"}
