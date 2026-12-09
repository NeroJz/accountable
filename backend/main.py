"""The Accountable FastAPI app."""

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException
from fastapi.responses import FileResponse

from backend import auth, db, seed, settings
from backend.crm import activities, contacts, dashboard, deals, organizations


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.load()
    if db.migrate():
        with db.engine.begin() as conn:
            seed.seed(conn)
    yield


DIST = db.ROOT / "frontend" / "dist"

app = FastAPI(
    title="Accountable", lifespan=lifespan, docs_url=None, redoc_url=None, openapi_url=None
)
for module in (auth, organizations, contacts, deals, activities, dashboard):
    app.include_router(module.router, prefix="/api", dependencies=[Depends(auth.current_user)])


@app.get("/api/health")
def health() -> dict:
    """Report that the backend is up."""
    return {"status": "ok"}


@app.get("/{path:path}", include_in_schema=False)
def frontend(path: str):
    """The built frontend: a file in dist as itself, any other address as the app (H1)."""
    if path == "api" or path.startswith("api/"):
        raise HTTPException(404, "Not found")
    candidate = (DIST / path).resolve()
    if candidate.is_file() and candidate.is_relative_to(DIST.resolve()):
        return FileResponse(candidate)
    if not (DIST / "index.html").is_file():
        raise HTTPException(404, "The frontend is not built. Run npm run build.")
    return FileResponse(DIST / "index.html")
