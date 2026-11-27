"""
FastAPI application entry point.
"""
import os
import logging
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from .database import engine, SessionLocal, Base
from .models import db_models  # noqa: F401 — registers ORM models
from .services.model_service import model_service
from .services.inventory_service import seed_inventory
from .routers import health, inventory, predictions, transfers, dashboard

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
log = logging.getLogger(__name__)

ROOT = Path(__file__).resolve().parent.parent.parent
FRONTEND_DIST = ROOT / "frontend" / "dist"


@asynccontextmanager
async def lifespan(app: FastAPI):
    # ── Startup ───────────────────────────────────────────────────────────────
    log.info("Creating database tables …")
    Base.metadata.create_all(bind=engine)

    log.info("Seeding initial inventory …")
    db = SessionLocal()
    try:
        seed_inventory(db)
    finally:
        db.close()

    log.info("Loading ML model …")
    model_service.load()

    yield
    # ── Shutdown ──────────────────────────────────────────────────────────────
    log.info("Application shutdown.")


app = FastAPI(
    title="Blood Inventory AI System",
    description="AI-Based Multi-Bank Blood Inventory Prediction & Redistribution",
    version="1.0.0",
    lifespan=lifespan,
)

# CORS — configurable via CORS_ORIGINS (comma-separated, defaults to *)
raw_origins = os.getenv("CORS_ORIGINS", "*").strip()
cors_origins = [o.strip() for o in raw_origins.split(",") if o.strip()] if raw_origins != "*" else ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=(cors_origins != ["*"]),
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── API Routers ───────────────────────────────────────────────────────────────
app.include_router(health.router, prefix="/api")
app.include_router(inventory.router)
app.include_router(predictions.router)
app.include_router(transfers.router)
app.include_router(dashboard.router)


# ── Serve React build in production ──────────────────────────────────────────
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/", include_in_schema=False)
    async def serve_index():
        return FileResponse(str(FRONTEND_DIST / "index.html"))

    @app.get("/{full_path:path}", include_in_schema=False)
    async def serve_spa(full_path: str):
        if full_path == "api" or full_path.startswith("api/"):
            raise HTTPException(status_code=404, detail="API endpoint not found")
        dist_root = FRONTEND_DIST.resolve()
        requested = (dist_root / full_path).resolve()
        if requested.is_relative_to(dist_root) and requested.exists() and requested.is_file():
            return FileResponse(str(requested))
        return FileResponse(str(dist_root / "index.html"))
