"""
Sacred Game Routes for FireGrid FO Simulation
Blessed web interface routes sanctified by Jinja2 templates.
"""

from fastapi import APIRouter, Request, HTTPException, Depends
from fastapi.templating import Jinja2Templates
from typing import Dict, Any, Optional
import os

from firegrid_core.mgrs import MGRSConverter, MGRSPrecision, create_mgrs_converter
from firegrid_core.target_manager import (
    TargetManager, ScenarioType, DifficultyLevel
)
from firegrid_core.forward_observer import ForwardObserver, FOExperience
from firegrid_core.schemas import IMapMeta

router = APIRouter(prefix="/game", tags=["game"])
templates = Jinja2Templates(directory="server/templates")

# Global game state (in production, use Redis or database)
active_sessions: Dict[str, Dict[str, Any]] = {}


def get_map_metadata() -> IMapMeta:
    """Get default map metadata for Korean training area."""
    return IMapMeta(
        version="1.0",
        name="ROK Training Area Alpha",
        image="/static/images/training_map.svg",
        pixelSize=(2048, 1536),
        scale=1.0,  # 1 pixel = 1 meter
        origin=(1024.0, 768.0),  # Center of map
        collision={"gridSize": 32, "blockedCells": []},
        blurZones=[]
    )


@router.get("/")
async def main_menu(request: Request):
    """Sacred main menu - gateway to FO training."""
    return templates.TemplateResponse("main_menu.html", {
        "request": request,
        "title": "FireGrid - Forward Observer Training",
        "version": "2.0.0 - FO Simulation"
    })


# Sacred routes removed - direct training access blessed by Omnissiah


@router.post("/start")
async def start_training(request: Request, observer_id: str = "FO001"):
    """Start sacred FO training scenario."""
    import uuid
    from datetime import datetime
    
    session_id = str(uuid.uuid4())[:8]
    
    # Initialize sacred game systems
    map_meta = get_map_metadata()
    mgrs_converter = create_mgrs_converter(map_meta)
    target_manager = TargetManager(mgrs_converter, hash(session_id))
    
    # Sacred single scenario - blessed random training
    scenario_type = ScenarioType.BASIC_FIRE
    difficulty = DifficultyLevel.QUALIFIED  # Fixed difficulty
    
    # Create and load scenario
    training_scenario = target_manager.create_scenario(
        scenario_type, difficulty, (100, 100, 1900, 1400)
    )
    target_manager.load_scenario(training_scenario.scenario_id)
    
    # Create session data
    session_data = {
        "session_id": session_id,
        "observer_id": observer_id,
        "scenario_id": training_scenario.scenario_id,
        "scenario": training_scenario,
        "target_manager": target_manager,
        "mgrs_converter": mgrs_converter,
        "start_time": datetime.now(),
        "status": "active",
        "observations": [],
        "fire_missions": [],
        "current_score": 0
    }
    
    active_sessions[session_id] = session_data
    
    # Sacred response blessed by the machine spirit
    return {
        "success": True,
        "session_id": session_id,
        "scenario_id": training_scenario.scenario_id,
        "scenario_name": training_scenario.name,
        "observer_id": observer_id,
        "status": "started",
        "targets_count": len(training_scenario.targets),
        "message": "Sacred training initiated by the Omnissiah",
        "play_url": f"/game/play/{session_id}"
    }


@router.get("/play/{session_id}")
async def game_view(request: Request, session_id: str):
    """Sacred main game interface - FO simulation."""
    if session_id not in active_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session = active_sessions[session_id]
    scenario = session["scenario"]
    
    # Get visible targets for initial display
    target_manager = session["target_manager"]
    # Observer position in center of map (pixel coordinates -> MGRS)
    observer_pixel_x = 1000  # Center of map width
    observer_pixel_y = 750   # Center of map height
    observer_position = session["mgrs_converter"].pixel_to_mgrs(
        observer_pixel_x, observer_pixel_y, MGRSPrecision.TEN_M
    )
    # For debugging: Show all active targets regardless of visibility
    # visible_targets = target_manager.get_visible_targets(observer_position, 1.0)
    visible_targets = list(target_manager.target_states.values())
    
    map_meta = get_map_metadata()
    map_width, map_height = map_meta.pixelSize
    
    game_state = {
        "session_id": session_id,
        "observer_id": session["observer_id"],
        "scenario_name": scenario.name,
        "map_image": map_meta.image,
        "map_width": map_width,
        "map_height": map_height,
        "targets": [
            {
                "id": target.target_id,
                "mgrs": session["mgrs_converter"].format_mgrs(target.position_mgrs),
                "type": target.target_type.value,
                "status": target.status.value,
                "priority": target.priority,
                "pixel_x": session["mgrs_converter"].mgrs_to_pixel(target.position_mgrs)[0],
                "pixel_y": session["mgrs_converter"].mgrs_to_pixel(target.position_mgrs)[1],
                "left_percent": session["mgrs_converter"].mgrs_to_pixel(target.position_mgrs)[0] / map_width * 100,
                "top_percent": session["mgrs_converter"].mgrs_to_pixel(target.position_mgrs)[1] / map_height * 100
            } for target in visible_targets
        ],
        "current_score": session["current_score"],
        "objectives": scenario.victory_conditions
    }
    
    return templates.TemplateResponse("game_view.html", {
        "request": request,
        "game_state": game_state,
        "title": f"FO 훈련 - {scenario.name}",
        "google_maps_api_key": os.getenv("GOOGLE_MAPS_API_KEY", "")
    })


@router.get("/results/{session_id}")
async def results_view(request: Request, session_id: str):
    """Sacred mission results and performance assessment."""
    if session_id not in active_sessions:
        raise HTTPException(status_code=404, detail="Session not found")
    
    session = active_sessions[session_id]
    
    # Calculate performance metrics (simplified for now)
    results = {
        "session_id": session_id,
        "scenario_name": session["scenario"].name,
        "total_score": session.get("final_score", 0),
        "accuracy_score": session.get("accuracy_score", 0),
        "effectiveness_score": session.get("effectiveness_score", 0),
        "performance_grade": session.get("grade", "SATISFACTORY"),
        "targets_destroyed": session.get("targets_destroyed", 0),
        "adjustments_made": session.get("total_adjustments", 0),
        "mission_time": session.get("mission_duration", 0),
        "recommendations": session.get("recommendations", [])
    }
    
    return templates.TemplateResponse("results.html", {
        "request": request,
        "results": results,
        "title": "훈련 결과"
    })