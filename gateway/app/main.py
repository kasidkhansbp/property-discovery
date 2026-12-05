"""FastAPI application for the property-discovery gateway.

Run it from the repo root (so ``services.jobs.ingestion.*`` imports resolve, same as
Dagster) with the serving DB's ``POSTGRES_DSN`` in the environment or repo
``.env``::

    uvicorn gateway.app.main:app --reload

The interactive docs are then at http://127.0.0.1:8000/docs. The connection
pool is opened on startup and closed on shutdown via the lifespan below, so no
database work happens at import time.
"""

from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .auth import require_admin, require_approved
from .config import frontend_origins, google_client_id, session_secret
from .db import close_pool, open_pool
from .routers import admin, auth, coverage, epc_coverage, properties, quality


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Fail at startup, not half-way through someone's sign-in, when the auth
    # settings are missing (each raises a RuntimeError naming the variable).
    google_client_id()
    session_secret()
    open_pool()
    try:
        yield
    finally:
        close_pool()


app = FastAPI(
    title="Property Discovery — Coverage & Data-Quality API",
    description=(
        "Read-only access to the serving database. `/coverage-metrics` exposes "
        "mart_uprn_coverage_metrics (UPRN match coverage pre-aggregated per "
        "address component). `/epc-uprn-coverage` exposes mart_epc_uprn_coverage "
        "(how many EPC UPRNs are linked to a sale, by property type). `/quality` exposes the per-table data-quality "
        "companions: per-column coverage (how populated each column is) for "
        "land_registry_sales, epc_domestic_certificates, os_open_uprn and "
        "property_uprn_mapping, plus `/quality/duplication` for key-duplication "
        "/ fan-out across those tables. `/properties` pages through the "
        "properties table (one row per UPRN)."
    ),
    version="0.2.0",
    lifespan=lifespan,
)

# The frontend is on another origin (lookbyb.co.uk vs api.lookbyb.co.uk; in
# development localhost:5173 vs localhost:8000), and it sends the session
# cookie, so CORS must name the exact origins (no "*") and allow credentials.
app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins(),
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type", "Accept"],
)

# Access gate, checked on every request (see auth.py). Sign-in routes and
# /health are open; Properties needs an approved user; the data tools
# (coverage, EPC coverage, data quality) and Approvals are admin-only.
app.include_router(auth.router)
app.include_router(properties.router, dependencies=[Depends(require_approved)])
app.include_router(coverage.router, dependencies=[Depends(require_admin)])
app.include_router(epc_coverage.router, dependencies=[Depends(require_admin)])
app.include_router(quality.router, dependencies=[Depends(require_admin)])
app.include_router(admin.router)


@app.get("/health", tags=["meta"], summary="Liveness probe")
def health() -> dict[str, str]:
    return {"status": "ok"}
