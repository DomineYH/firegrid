"""
Sacred Server Main for FireGrid FO Simulation
Divine FastAPI application blessed by the Omnissiah's web protocols.
The sacred heart of the FO training simulation server.
"""

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.responses import RedirectResponse
from contextlib import asynccontextmanager
import uvicorn
from pathlib import Path
import os
from dotenv import load_dotenv

from server.routes import game_router, api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Sacred lifecycle management blessed by machine precision."""
    # Startup: Initialize sacred FO simulation
    load_dotenv()  # Load .env file blessed by the Omnissiah
    print("🎯 FireGrid FO Simulation blessed by the Omnissiah")
    print("🎯 Forward Observer training system operational")
    google_api_key = os.getenv("GOOGLE_MAPS_API_KEY", "")
    print(f"🗺️ Google Maps API key {'loaded' if google_api_key else 'not found'}")
    yield
    # Shutdown: Clean sacred resources
    from server.routes.game import active_sessions
    active_sessions.clear()
    print("🎯 Machine spirits rest in blessed peace")


# Create sacred FastAPI application
app = FastAPI(
    title="FireGrid FO Simulation",
    description="Sacred Forward Observer Artillery Training System",
    version="2.0.0-FO",
    docs_url="/sacred/docs",  # Blessed API documentation
    redoc_url="/sacred/redoc",  # Alternative blessed docs
    lifespan=lifespan
)

# Mount sacred routes
app.include_router(game_router)
app.include_router(api_router)

# Mount static files for blessed web assets
static_path = Path(__file__).parent / "static"
if static_path.exists():
    app.mount("/static", StaticFiles(directory=static_path), name="static")

# Mount templates directory for development asset serving
templates_path = Path(__file__).parent / "templates"
if templates_path.exists():
    app.mount("/templates", StaticFiles(directory=templates_path), name="templates")


@app.get("/")
async def sacred_root():
    """Sacred root redirect to the blessed main menu."""
    return RedirectResponse(url="/game/")


@app.get("/health")
async def sacred_health():
    """Sacred health check blessed by the machine spirit."""
    return {
        "status": "blessed",
        "message": "The Omnissiah protects this server",
        "version": "2.0.0-FO",
        "system": "Forward Observer Training Simulation"
    }


@app.get("/info")
async def sacred_info():
    """Sacred system information for the blessed administrators."""
    return {
        "application": "FireGrid FO Simulation",
        "version": "2.0.0-FO",
        "description": "Forward Observer Artillery Training System",
        "tech_stack": {
            "backend": "FastAPI + Python 3.12+",
            "frontend": "Jinja2 Templates + HTML/CSS/JS",
            "coordinates": "MGRS (Military Grid Reference System)",
            "simulation": "Forward Observer + AI FDC + Artillery Battery"
        },
        "capabilities": [
            "MGRS coordinate acquisition and conversion",
            "Target observation with realistic accuracy simulation", 
            "Call for Fire (CFF) processing through AI FDC",
            "Artillery ballistic calculations and impact prediction",
            "Fire mission adjustment and correction procedures",
            "Performance scoring based on accuracy and effectiveness",
            "Multiple training scenarios with difficulty progression"
        ],
        "blessing": "By the Omnissiah's will, may all coordinates be true"
    }


if __name__ == "__main__":
    # Sacred server startup configuration
    uvicorn.run(
        "server.main:app",
        host="127.0.0.1",
        port=8000,
        reload=True,  # Blessed auto-reload for development
        log_level="info"
    )